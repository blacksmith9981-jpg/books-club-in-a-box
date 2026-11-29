"""Free library: cleaned public-domain texts, chapters API, free filter and reading progress."""
from unittest import mock

from django.test import TestCase
from rest_framework.test import APIClient

from config.testutils import client_for, make_book, make_user
from readinglist.models import ReadingProgress
from . import free_texts
from .models import Chapter


def make_free_book(title="Emma", chapters=3):
    book = make_book(title, "Jane Austen", free_source_url="https://standardebooks.org/ebooks/jane-austen/emma", free_words=chapters * 100)
    for number in range(1, chapters + 1):
        Chapter.objects.create(book=book, number=number, title=f"Chapter {number}", content=f"<p>Text {number}</p>", words=100)
    return book


class CleanerTests(TestCase):
    def test_keeps_safe_formatting_and_removes_everything_else(self):
        xhtml = (
            '<html><head><title>IV</title><script>alert(1)</script></head><body>'
            '<section id="c4"><h2 epub:type="ordinal">IV</h2>'
            '<p class="x" onclick="steal()">It was <i>very</i> late<a href="endnotes.xhtml#n1" epub:type="noteref">1</a>.</p>'
            '<p><img src="x.png" alt="a picture"/>Line one<br/>Line two &amp; more</p>'
            '<p><a href="https://example.com">a link</a></p><script>bad()</script></section></body></html>'
        )
        cleaned = free_texts.clean_html(xhtml)
        self.assertEqual(cleaned.replace("\n", ""), "<h2>IV</h2><p>It was <i>very</i> late.</p><p>Line one<br>Line two &amp; more</p><p>a link</p>")
        for unsafe in ("script", "onclick", "class=", "href", "img", "alert", "bad()", ">1<"):
            self.assertNotIn(unsafe, cleaned)

    def test_short_part_titles_join_the_next_chapter_and_front_matter_is_skipped(self):
        long_text = "<p>" + "word " * 60 + "</p>"
        files = [
            ("text/titlepage.xhtml", "<body><h1>Title</h1></body>"),
            ("text/book-1.xhtml", "<head><title>Book One</title></head><body><h2>Book One</h2></body>"),
            ("text/chapter-1.xhtml", f"<head><title>I</title></head><body>{long_text}</body>"),
            ("text/colophon.xhtml", "<body><p>Made by volunteers</p></body>"),
        ]
        chapters = free_texts.build_chapters(files)
        self.assertEqual(len(chapters), 1)
        self.assertEqual(chapters[0]["title"], "Chapter I")
        self.assertTrue(chapters[0]["html"].startswith("<h2>Book One</h2>"))
        self.assertEqual(chapters[0]["words"], 62)

    def test_load_into_database_is_repeatable(self):
        book = make_book("Persuasion", "Jane Austen")
        saved = {"repo": "jane-austen_persuasion", "source_url": "https://standardebooks.org/ebooks/jane-austen/persuasion",
                 "chapters": [{"title": "Chapter I", "html": "<p>One</p>", "words": 1}, {"title": "Chapter II", "html": "<p>Two</p>", "words": 1}]}
        with mock.patch.object(free_texts, "free_book_list", return_value=[{"title": "Persuasion", "repo": "jane-austen_persuasion"}]), \
                mock.patch.object(free_texts, "load_saved", return_value=saved):
            self.assertEqual(free_texts.load_into_database(log=lambda *_: None), (1, 0))
            self.assertEqual(free_texts.load_into_database(log=lambda *_: None), (0, 1))
        book.refresh_from_db()
        self.assertTrue(book.free_to_read)
        self.assertEqual(list(book.chapters.values_list("number", "title")), [(1, "Chapter I"), (2, "Chapter II")])

    def test_every_listed_free_book_has_a_downloaded_text(self):
        for entry in free_texts.free_book_list():
            self.assertTrue(free_texts.text_path(entry["repo"]).exists(), f"missing text for {entry['title']}")


class FreeLibraryApiTests(TestCase):
    def setUp(self):
        self.emma = make_free_book("Emma", chapters=3)
        self.modern = make_book("Dune", "Frank Herbert")

    def test_free_filter_and_flags(self):
        results = APIClient().get("/api/books/?free=true").data["results"]
        self.assertEqual([b["title"] for b in results], ["Emma"])
        self.assertTrue(results[0]["free_to_read"])
        self.assertEqual(results[0]["reading_minutes"], 1)
        self.assertFalse(APIClient().get(f"/api/books/{self.modern.id}/").data["free_to_read"])

    def test_table_of_contents_and_chapter(self):
        toc = APIClient().get(f"/api/books/{self.emma.id}/chapters/").data
        self.assertEqual([c["number"] for c in toc["chapters"]], [1, 2, 3])
        self.assertIn("Public domain", toc["license"])
        self.assertIsNone(toc["progress"])
        chapter = APIClient().get(f"/api/books/{self.emma.id}/chapters/2/").data
        self.assertEqual((chapter["content"], chapter["previous"], chapter["next"], chapter["total"]), ("<p>Text 2</p>", 1, 3, 3))
        self.assertIsNone(APIClient().get(f"/api/books/{self.emma.id}/chapters/1/").data["previous"])
        self.assertIsNone(APIClient().get(f"/api/books/{self.emma.id}/chapters/3/").data["next"])

    def test_non_free_book_and_missing_chapter_are_404(self):
        self.assertEqual(APIClient().get(f"/api/books/{self.modern.id}/chapters/").status_code, 404)
        self.assertEqual(APIClient().get(f"/api/books/{self.emma.id}/chapters/9/").status_code, 404)

    def test_reading_progress_saved_per_reader(self):
        alice, bob = client_for(make_user("alice")), client_for(make_user("bob"))
        url = f"/api/reading-progress/{self.emma.id}/"
        self.assertEqual(alice.put(url, {"chapter": 2, "position": 0.4}, format="json").status_code, 200)
        self.assertEqual(alice.put(url, {"chapter": 3, "position": 0.1}, format="json").data["chapter"], 3)  # update, not duplicate
        self.assertEqual(ReadingProgress.objects.count(), 1)
        self.assertEqual(bob.get(url).status_code, 404)  # bob has not started it
        mine = alice.get("/api/reading-progress/").data
        self.assertEqual((mine[0]["book_detail"]["title"], mine[0]["chapter"], mine[0]["total_chapters"], mine[0]["chapter_title"]), ("Emma", 3, 3, "Chapter 3"))
        self.assertEqual(alice.get(f"/api/books/{self.emma.id}/chapters/").data["progress"]["chapter"], 3)

    def test_reading_progress_validation_and_login(self):
        alice = client_for(make_user("alice"))
        url = f"/api/reading-progress/{self.emma.id}/"
        self.assertEqual(alice.put(url, {"chapter": 7, "position": 0.1}, format="json").status_code, 400)
        self.assertEqual(alice.put(url, {"chapter": 1, "position": 1.5}, format="json").status_code, 400)
        self.assertEqual(alice.put(f"/api/reading-progress/{self.modern.id}/", {"chapter": 1, "position": 0}, format="json").status_code, 404)
        self.assertEqual(APIClient().put(url, {"chapter": 1, "position": 0}, format="json").status_code, 401)
