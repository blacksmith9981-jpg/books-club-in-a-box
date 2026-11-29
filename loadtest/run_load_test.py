"""
Load test for NFR-02 (search speed) and NFR-06 (100 concurrent users).
Standard library only. Run it against a server that uses a COPY of the database (see loadtest/README.md).

  python loadtest/run_load_test.py --scenario search --users 50 --duration 60
  python loadtest/run_load_test.py --scenario mixed  --users 100 --duration 60

Each virtual user is a thread that keeps making requests for `duration` seconds,
waiting `think` seconds (random range) between requests like a real reader.
"""
import argparse
import json
import random
import statistics
import threading
import time
import urllib.error
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor

SEARCHES = ["austen", "orwell", "dune", "the", "love", "war", "king", "night", "tolkien", "murder",
            "pride", "history", "girl", "sea", "christie", "woolf", "space", "garden", "house", "fire"]
PASSWORD = "Load-Test-Reader-77"


class Client:
    def __init__(self, base, token=None):
        self.base, self.token = base.rstrip("/"), token

    def call(self, method, path, body=None):
        headers = {"Content-Type": "application/json"}
        if self.token:
            headers["Authorization"] = f"Bearer {self.token}"
        data = json.dumps(body).encode() if body is not None else None
        request = urllib.request.Request(self.base + path, data=data, method=method, headers=headers)
        start = time.perf_counter()
        try:
            with urllib.request.urlopen(request, timeout=30) as response:
                payload = response.read()
                status = response.status
        except urllib.error.HTTPError as exc:
            payload, status = exc.read(), exc.code
        except Exception:  # connection refused, reset, timeout
            payload, status = b"", 0
        return status, time.perf_counter() - start, payload


def setup_accounts(base, count):
    """Create (or sign in) `count` load-test readers; returns their access tokens."""
    tokens = []
    for index in range(count):
        email = f"lt_reader_{index}@loadtest.example"
        anon = Client(base)
        anon.call("POST", "/auth/register/", {"username": f"lt_reader_{index}", "email": email, "password": PASSWORD})
        status, _, payload = anon.call("POST", "/auth/login/", {"email": email, "password": PASSWORD})
        if status != 200:
            raise SystemExit(f"Could not sign in load-test reader {index}: HTTP {status}")
        tokens.append(json.loads(payload)["access"])
    return tokens


def catalog_facts(base):
    client = Client(base)
    books = json.loads(client.call("GET", "/books/?page_size=100")[2])["results"]
    clubs = json.loads(client.call("GET", "/clubs/?page_size=50")[2])["results"]
    discussions = []
    for club in clubs:
        discussions += [d["id"] for d in json.loads(client.call("GET", f"/clubs/{club['id']}/discussions/")[2])["results"]]
    return [b["id"] for b in books], [c["id"] for c in clubs], discussions


def search_action(client, facts, rng):
    query = rng.choice(SEARCHES)
    return "GET /books/?search=", client.call("GET", f"/books/?search={query}&page=1&page_size=24")


def mixed_action(client, facts, rng):
    books, clubs, discussions = facts
    roll = rng.random()
    if roll < 0.25:
        return search_action(client, facts, rng)
    if roll < 0.40:
        return "GET /books/", client.call("GET", f"/books/?page={rng.randint(1, 5)}&page_size=24&ordering=title")
    if roll < 0.52:
        return "GET /books/<id>/", client.call("GET", f"/books/{rng.choice(books)}/")
    if roll < 0.60:
        return "GET /books/<id>/reviews/", client.call("GET", f"/books/{rng.choice(books)}/reviews/")
    if roll < 0.68:
        return "GET /clubs/", client.call("GET", "/clubs/?page=1&page_size=12")
    if roll < 0.76 and clubs:
        return "GET /clubs/<id>/discussions/", client.call("GET", f"/clubs/{rng.choice(clubs)}/discussions/")
    if roll < 0.82 and discussions:
        return "GET /discussions/<id>/comments/", client.call("GET", f"/discussions/{rng.choice(discussions)}/comments/")
    if roll < 0.88 and client.token:
        return "GET /reading-list/", client.call("GET", "/reading-list/")
    if roll < 0.92 and client.token:
        return "GET /me/", client.call("GET", "/me/")
    if client.token:  # 8% writes: save a book, then remove it again (shelf stays clean)
        book = rng.choice(books)
        status, seconds, payload = client.call("POST", "/reading-list/", {"book": book})
        if status == 400:  # already saved by this reader in another thread
            status = 201
        client.call("DELETE", f"/reading-list/{book}/")
        return "POST /reading-list/", (status, seconds, payload)
    return "GET /books/genres/", client.call("GET", "/books/genres/")


def run(args):
    base = args.base.rstrip("/")
    facts = catalog_facts(base)
    tokens = setup_accounts(base, args.accounts) if args.scenario == "mixed" else []
    action = search_action if args.scenario == "search" else mixed_action
    results = []          # (endpoint, status, seconds)
    lock = threading.Lock()
    stop_at = time.perf_counter() + args.duration

    def virtual_user(number):
        rng = random.Random(number)
        client = Client(base, tokens[number % len(tokens)] if tokens else None)
        time.sleep(rng.uniform(0, min(5, args.duration / 4)))  # ramp up over the first seconds
        while time.perf_counter() < stop_at:
            name, (status, seconds, _) = action(client, facts, rng)
            with lock:
                results.append((name, status, seconds))
            time.sleep(rng.uniform(*args.think))

    started = time.perf_counter()
    with ThreadPoolExecutor(max_workers=args.users) as pool:
        list(pool.map(virtual_user, range(args.users)))
    elapsed = time.perf_counter() - started
    return summarize(args, results, elapsed)


def percentile(values, pct):
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, max(0, round(pct / 100 * len(ordered)) - 1))] if ordered else 0


def summarize(args, results, elapsed):
    failures = [r for r in results if not 200 <= r[1] < 300]
    times = [r[2] for r in results]
    by_endpoint = defaultdict(list)
    for name, status, seconds in results:
        by_endpoint[name].append(seconds)
    report = {
        "scenario": args.scenario, "users": args.users, "duration_s": args.duration, "think_s": args.think,
        "requests": len(results), "failures": len(failures),
        "failure_rate_pct": round(100 * len(failures) / max(1, len(results)), 3),
        "failure_statuses": sorted({r[1] for r in failures}),
        "throughput_rps": round(len(results) / elapsed, 1),
        "p50_s": round(statistics.median(times), 3) if times else 0,
        "p95_s": round(percentile(times, 95), 3), "max_s": round(max(times), 3) if times else 0,
        "endpoints": {name: {"count": len(v), "p95_s": round(percentile(v, 95), 3)} for name, v in sorted(by_endpoint.items())},
    }
    print(json.dumps(report, indent=2))
    if args.out:
        with open(args.out, "w", encoding="utf-8") as handle:
            json.dump(report, handle, indent=2)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--base", default="http://127.0.0.1:8001/api")
    parser.add_argument("--scenario", choices=["search", "mixed"], default="search")
    parser.add_argument("--users", type=int, default=50)
    parser.add_argument("--duration", type=int, default=60)
    parser.add_argument("--think", type=float, nargs=2, default=[1.0, 3.0], metavar=("MIN", "MAX"))
    parser.add_argument("--accounts", type=int, default=10, help="signed-in readers shared by the virtual users (mixed)")
    parser.add_argument("--out", help="also save the JSON report to this file")
    run(parser.parse_args())
