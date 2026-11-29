# Software Requirements Specification (SRS)

## Books Club in a Box

A web platform for book clubs, discussions, reviews, reader recommendations and free reading of public-domain classics.

Salim Habib University, Department of Computer Science, Software Engineering, Fall 2026

| Team member | University ID | Role |
|---|---|---|
| Muhammad Hayyan | F25CSC064 | ROLE_HAYYAN |
| Sharjeel Mahmood | F25CSC107 | ROLE_SHARJEEL |
| Nasir Jafri | F25CSC051 | ROLE_NASIR |

## Document Control

**Project name:** Books Club in a Box

**Document status:** Approved for final submission (version 1.0)

**Stakeholders:** Course instructor (client and product owner): Muhammad Umer Mehmood. Project team: Muhammad Hayyan, Sharjeel Mahmood, Nasir Jafri. End users: readers and book-club members.

| Version | Date | Author | Approved by | Description of change |
|---|---|---|---|---|
| 0.1 | Before 2026-11-24 | Project team | Course instructor | Revised project proposal with eight system diagrams |
| 0.2 | Before 2026-11-24 | Project team | Course instructor | User stories US-01 to US-12 with acceptance criteria; requirements recorded in Trello |
| 0.9 | 2026-11-29 | Project team | Project team | Implementation verified against every requirement (test report) |
| 1.1 | 2026-11-30 | Project team | Project team | Live deployment recorded (Vercel and PythonAnywhere) |
| 1.0 | 2026-11-30 | Project team | Pending instructor sign-off (Section 12) | Complete SRS following the course template, aligned with the delivered system, including approved changes CR-1 to CR-6 |

# 1. Introduction

## 1.1 Purpose

This document specifies the software requirements for Books Club in a Box, version 1.0. It is intended for the course instructor (client), the project team (developers and testers), and anyone who installs, tests or maintains the system. It covers the complete release: the React web frontend, the Django REST API backend and the SQLite database.

## 1.2 Scope

Books Club in a Box is a web system that brings book discovery, reading and conversation into one place: readers find books, read public-domain classics in full, join book clubs, discuss, review, recommend and keep a personal reading list.

**In scope:**

- Account registration, sign-in with email and password, and sign-out.
- Browsing and searching a catalog of 149 books in 14 genres, and adding further books found through Google Books.
- A free library: 49 public-domain classics that can be read in full inside the site, with a reader that remembers each reader's place.
- Creating and joining book clubs; club discussions, replies and likes.
- Rating and reviewing books; recommending books to other readers or to a club.
- A personal reading list with reading statuses (Want to read, Currently reading, Finished).
- Editable reader profiles and public reader pages.

**Out of scope:**

- Buying books, online payments or subscriptions.
- Showing copyrighted books in full (only public-domain texts can be read; other books link to Open Library and Google Books).
- Live video or audio meetings.
- Content moderation tools beyond the standard Django administration site.
- Email or SMS notifications.
- Native mobile apps (the website is responsive and works in mobile browsers).

## 1.3 Definitions, Acronyms and Abbreviations

| Term | Definition |
|---|---|
| SRS | Software Requirements Specification |
| FR / NFR | Functional requirement / Non-functional requirement |
| US | User story |
| UC | Use case |
| CR | Change request |
| API | Application Programming Interface; here the REST API of the backend |
| REST | Representational State Transfer, the style of the backend's HTTP interface |
| JSON | JavaScript Object Notation, the data format exchanged between frontend and backend |
| JWT | JSON Web Token, used to authenticate signed-in readers |
| Visitor | A person using the site without signing in |
| Reader | A registered, signed-in user |
| Member | A reader who has joined a particular book club |
| Founder | The reader who created a book club (club admin) |
| Discussion | A post started inside a book club (the proposal calls its title the "topic") |
| Comment / reply | A response to a discussion |
| Reading list (shelf) | A reader's personal list of saved books |
| Free library | The set of public-domain books that can be read in full inside the site |
| Public domain | Works whose copyright has expired, which anyone may copy and share |
| Standard Ebooks | A volunteer project publishing carefully proofread public-domain ebooks under CC0 |
| CC0 | Creative Commons Zero, a public-domain dedication |
| SQLite | A file-based relational database engine |
| MoSCoW | Prioritization method: Must, Should, Could, Won't have |

## 1.4 References

- Books Club in a Box: Revised Project Proposal and Diagrams, project team, November 2026.
- Books Club in a Box: User Stories and Trello Requirements, project team, November 2026.
- Software Requirements Specification (SRS) Template, Muhammad Umer Mehmood, 2026-11-24.
- ISO/IEC/IEEE 29148:2018, Systems and software engineering: Requirements engineering.
- IEEE Std 830-1998, Recommended Practice for Software Requirements Specifications.
- Backend setup and API reference: `backend/SETUP.md` in the project repository.
- Test report (verification of every requirement): `backend/TEST_REPORT.md` in the project repository.
- Google Books API documentation: https://developers.google.com/books
- Standard Ebooks: https://standardebooks.org

## 1.5 Document Overview

Section 2 describes the product as a whole: its context, users, environment and constraints. Section 3 lists every functional requirement grouped by feature, followed by use case specifications (3.3) and user stories with acceptance criteria (3.4). Section 4 covers external interfaces and Section 5 the measurable non-functional requirements. Sections 6 to 11 cover other requirements, the development method and tools, risks, data, acceptance and release, and change management. Section 12 is for sign-off. Appendix A traces every requirement to its design and tests, Appendix B contains all diagrams, and Appendix C lists open issues.

Instructors and reviewers will find the requirements in Sections 3 and 5 and the evidence in Appendix A. Developers should read Sections 2, 3, 4 and 9. Testers should read Sections 3.4, 5 and 10.

## 1.6 Requirement Conventions

Every requirement has a unique ID. Functional requirements use FR-x.y, where x is the number of the requirement in the original proposal (FR-01 to FR-12) and y numbers its detailed statements; requirements added through approved change requests continue at FR-13. Non-functional requirements use NFR-n and keep the proposal's numbering (NFR-01 is NFR-1). IDs are never reused.

"Shall" means mandatory, "should" means recommended, and "may" means optional. Each requirement is clear, testable, traceable to a business need and feasible.

| Priority | Meaning |
|---|---|
| Must have | The release fails without it. |
| Should have | Important, but a workaround exists. |
| Could have | Desirable if time and budget allow. |
| Won't have (this release) | Agreed to be postponed. |

# 2. Overall Description

## 2.1 Product Perspective

Books Club in a Box is a new, self-contained web application; it does not replace an existing system. Readers today discover books in one service and discuss them in unrelated messaging apps, which makes conversations hard to organize and recommendations hard to revisit. The product puts discovery, reading and discussion in one place.

The system has three parts: a React single-page web application, a Django REST API, and a SQLite database. It uses these external services:

- **Google Books API** (optional, needs a free key): searching for books that are not in the catalog and adding them.
- **Open Library Covers**: book cover images, loaded directly by the reader's browser.
- **Standard Ebooks**: source of the public-domain texts, downloaded once by the developers and stored with the project, so reading never depends on this service at run time.

The context diagram (Appendix B, Figure B-4) shows these boundaries.

## 2.2 Product Functions

- Register, sign in and sign out; edit a profile; view other readers' public pages.
- Browse, search, filter and sort the book catalog; view a book's details, ratings and reviews.
- Read 49 public-domain classics in full, with chapters, themes, text size and a saved reading place.
- Create and join book clubs; start discussions, reply and like posts.
- Rate and review books; recommend books to readers or clubs.
- Keep a reading list with reading statuses.
- Search Google Books and add missing books to the catalog.

## 2.3 User Classes and Characteristics

| User class | Description | Technical skill | Frequency of use |
|---|---|---|---|
| Visitor | Browses and searches the catalog, reads free classics, reads club discussions, registers | Low | Occasional |
| Reader | Signed-in user: reviews, recommends, keeps a reading list, edits a profile, adds books from Google Books | Low | Weekly |
| Club member | Reader who joined a club: posts discussions, replies and likes | Low | Several times a week |
| Club founder | Reader who created a club; automatically its first member and admin | Low | Weekly |
| Administrator | Project team member using the Django administration site to inspect or correct data | High | Rarely |

## 2.4 Operating Environment

**Platforms / OS:** Any operating system with a current version of Google Chrome, Microsoft Edge or Mozilla Firefox (desktop or mobile). Development and testing were done on Windows 11.

**Hardware:** Any computer, tablet or phone able to run a modern browser; screen widths from 375 pixels upwards are supported. The server needs about 100 MB of disk space for the code and database.

**Software dependencies:** Python 3.15, Django 6.1, Django REST Framework 3.18, Simple JWT 5.5, django-cors-headers 4.9, SQLite 3.53; Node.js 22 and npm 10 for building the frontend; React 19, React Router 7, Vite 8, Tailwind CSS 4, Motion 14. Optional: a free Google Books API key.

## 2.5 Design and Implementation Constraints

- The database shall be SQLite (team decision D1, 2026-11-24), which limits write concurrency; this is addressed with WAL mode (Section 5, NFR-6).
- The backend shall use Python, Django and Django REST Framework; the frontend shall use React with Vite.
- Only free tools, services and hosting may be used (student project, no budget).
- Copyright law: only public-domain books may be shown in full.
- The project must be finished and submitted within the Fall 2026 semester.
- No API keys, passwords or other credentials may be stored in the source code or the repository.

## 2.6 Assumptions and Dependencies

- Users have a stable internet connection and a current web browser with JavaScript enabled.
- Cover images depend on Open Library being reachable; if a cover fails, a typographic placeholder cover is shown.
- Google Books search depends on the Google Books API and a valid free API key; without them the rest of the system works and a friendly "unavailable" message is shown.
- The hosting providers (Vercel and PythonAnywhere free plans) remain available and free.
- The public-domain status of the 49 free books applies in the United States and in Pakistan.

## 2.7 Business Objectives and Success Metrics

| Objective | Metric | Target | Measured by |
|---|---|---|---|
| One place to discover and discuss books | Requirements FR-01 to FR-12 delivered | 12 of 12 | Acceptance tests (Appendix A) |
| Make reading part of the platform | Books readable in full inside the site | At least 40 | Free library count (achieved: 49) |
| Fast book search | Search response time (95th percentile, 50 users) | Under 3 s | Load test (achieved: 0.11 s) |
| Handle a class-sized audience | Failed requests with 100 concurrent users | Under 1% | Load test (achieved: 0%) |
| Easy to use without training | New reader registers, finds a book and joins a club | Under 5 minutes | Manual walkthrough |

# 3. System Features and Functional Requirements

Each feature below groups the detailed requirements derived from one requirement of the proposal (FR-01 to FR-12) or from an approved change request (FR-13 to FR-16). "Source" names where the requirement came from.

## 3.1 User Registration (FR-01)

**Description:** Lets a visitor create an account so they can join the reading community.

**Priority:** High

**Trigger / stimulus:** A visitor opens "Create an account" and submits the form.

**Expected response:** The system validates the data, creates the account, signs the reader in and shows their username in the header.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-1.1 | The system shall allow a visitor to register by providing a username, an email address and a password. | High | Proposal FR-01, US-01 |
| FR-1.2 | The system shall reject a registration whose email address is already registered, ignoring differences in capital letters. | High | Proposal FR-01, US-01 |
| FR-1.3 | The system shall reject usernames that are already taken (ignoring capitals) and passwords that fail the password rules (at least 8 characters, not common, not only numbers, not too similar to the username or email). | High | Team (security) |
| FR-1.4 | The system shall show each validation error next to the field it concerns and keep the other entered values. | Medium | Team (usability) |
| FR-1.5 | The system shall sign the new reader in automatically after successful registration. | Medium | Team (usability) |

## 3.2 User Login (FR-02)

**Description:** Lets a registered reader sign in with email and password, and sign out.

**Priority:** High

**Trigger / stimulus:** A visitor submits the sign-in form.

**Expected response:** Valid credentials sign the reader in; invalid credentials show an error.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-2.1 | The system shall allow a registered reader to sign in with their email address and password. | High | Proposal FR-02, US-02 |
| FR-2.2 | The system shall reject invalid credentials with the message "Invalid email or password.", without revealing which of the two was wrong. | High | Proposal FR-02, US-02 |
| FR-2.3 | The system shall keep the reader signed in across page reloads and renew the session automatically while the refresh token is valid (7 days). | Medium | Team |
| FR-2.4 | The system shall allow a signed-in reader to sign out, after which the old refresh token can no longer be used. | High | Team (security) |
| FR-2.5 | After a failed sign-in, the system shall offer a link to create an account with the entered email already filled in. | Low | Owner request |

## 3.3 Browse Books (FR-03)

**Description:** Lets anyone explore the catalog and open a book's details.

**Priority:** High

**Trigger / stimulus:** A user opens the home page or a book.

**Expected response:** The catalog shows books with covers; a book page shows its details, rating and reviews.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-3.1 | The system shall display the catalog of available books, 24 at a time, with a "Show more books" control. | High | Proposal FR-03, US-03 |
| FR-3.2 | The system shall show each book's title, author, genre and description, and its cover image when available. | High | Proposal FR-03, US-03 |
| FR-3.3 | The system shall allow filtering the catalog by genre and sorting it by title, author, newest, oldest or highest rated. | Medium | Team |
| FR-3.4 | The system shall provide a way back from a book page to the catalog. | Medium | US-03 |
| FR-3.5 | The system shall show each book's average rating and number of reviews. | Medium | Team |

## 3.4 Search Books (FR-04)

**Description:** Lets anyone find a specific book by title or author.

**Priority:** High

**Trigger / stimulus:** A user types in "Search the collection".

**Expected response:** Matching books are listed, or a no-results message is shown.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-4.1 | The system shall allow users to search books by title or author (and genre), ignoring capital letters. | High | Proposal FR-04, US-04 |
| FR-4.2 | The system shall display the matching books and their number. | High | Proposal FR-04, US-04 |
| FR-4.3 | The system shall display a no-results message with a way to reset the search when nothing matches. | Medium | US-04 |

## 3.5 Create Book Club (FR-05)

**Description:** Lets a signed-in reader start a book club around shared interests.

**Priority:** High

**Trigger / stimulus:** A reader submits the "Start your own circle" form.

**Expected response:** The club is created, the reader becomes its founder and first member, and the club appears in the club list.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-5.1 | The system shall allow only signed-in readers to create a club. | High | Proposal FR-05, US-05 |
| FR-5.2 | The system shall require a club name (unique, ignoring capitals, up to 80 characters) and a description. | High | Proposal FR-05, US-05 |
| FR-5.3 | The system shall allow choosing an optional first shared book from the catalog. | Low | Team |
| FR-5.4 | The system shall make the creator the club's first member with the founder (admin) role. | High | Team |
| FR-5.5 | The system shall show a newly created club in the club list. | High | US-05 |

## 3.6 Join Book Club (FR-06)

**Description:** Lets a reader join an existing club and take part in it.

**Priority:** High

**Trigger / stimulus:** A reader presses "Join" on a club card or club page.

**Expected response:** The reader is recorded as a member and can post and reply.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-6.1 | The system shall allow a signed-in reader to join an existing club. | High | Proposal FR-06, US-06 |
| FR-6.2 | The system shall record the reader as a club member (once only) and update the member count. | High | US-06 |
| FR-6.3 | The system shall let members view the discussions inside the club; visitors may also read them (decision D4). | High | Proposal FR-06, D4 |
| FR-6.4 | The system shall allow a member other than the founder to leave a club. | Medium | Team |
| FR-6.5 | The system shall list a club's members and allow searching clubs and showing only the clubs the reader has joined. | Medium | Team |

## 3.7 Start Book Discussions (FR-07)

**Description:** Lets club members start discussion posts.

**Priority:** High

**Trigger / stimulus:** A member submits "Start a discussion".

**Expected response:** The post appears at the top of the club's discussion list.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-7.1 | The system shall allow club members to create a discussion post (content up to 2000 characters, optional title). | High | Proposal FR-07, US-07 |
| FR-7.2 | The system shall show the new post in that club's discussion list. | High | US-07 |
| FR-7.3 | The system shall prevent readers who are not members from posting in that club. | High | US-07 |
| FR-7.4 | The system shall allow the author, and only the author, to edit or delete their post. | Medium | Team |

## 3.8 Comment on Discussions (FR-08)

**Description:** Lets members reply to discussions and read other replies.

**Priority:** High

**Trigger / stimulus:** A member submits "Add a reply" on a thread page.

**Expected response:** The reply appears under the discussion for everyone.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-8.1 | The system shall allow club members to post a comment (up to 1000 characters) on a discussion. | High | Proposal FR-08, US-08 |
| FR-8.2 | The system shall show the comment in that discussion, visible to other members and visitors. | High | US-08 |
| FR-8.3 | The system shall allow the author, and only the author, to edit or delete their comment. | Medium | Team |

## 3.9 Rate and Review Books (FR-09)

**Description:** Lets readers rate a book from one to five stars and write a review.

**Priority:** High

**Trigger / stimulus:** A reader submits the review form on a book page.

**Expected response:** The review is published and the book's average rating updates.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-9.1 | The system shall allow signed-in readers to rate a book from 1 to 5 stars. | High | Proposal FR-09, US-09 |
| FR-9.2 | The system shall allow a written review (up to 2000 characters) with the rating. | High | Proposal FR-09, US-09 |
| FR-9.3 | The system shall show saved ratings and reviews on the book page to everyone. | High | US-09 |
| FR-9.4 | The system shall allow one review per reader per book, which the reader may edit or delete. | Medium | Team |

## 3.10 Recommend Books (FR-10)

**Description:** Lets readers recommend a book to another reader or to one of their clubs.

**Priority:** High

**Trigger / stimulus:** A reader submits "Send recommendation" on a book page.

**Expected response:** The recommendation is saved and shown to its recipients.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-10.1 | The system shall allow a signed-in reader to recommend a chosen book to another reader (by username) or to a club they belong to. | High | Proposal FR-10, US-10 |
| FR-10.2 | The system shall allow an optional message of up to 500 characters with the recommendation. | High | US-10 |
| FR-10.3 | The system shall show recommendations to their intended readers ("Received") and to the sender ("Sent"); club recommendations are visible to that club's members. | High | US-10 |
| FR-10.4 | The system shall reject recommendations to oneself and to unknown usernames, with a clear message. | Medium | Team |

## 3.11 Manage Reading List (FR-11)

**Description:** Lets readers save books to a personal list and manage it.

**Priority:** High

**Trigger / stimulus:** A reader presses "Save to my shelf", changes a status, or presses "Remove".

**Expected response:** The shelf updates immediately and the change is saved.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-11.1 | The system shall allow a signed-in reader to add a book to their reading list (once per book). | High | Proposal FR-11, US-11 |
| FR-11.2 | The system shall show the reader's saved books on the "My shelf" page. | High | US-11 |
| FR-11.3 | The system shall allow the reader to remove a saved book. | High | US-11 |
| FR-11.4 | The system shall let the reader mark each saved book as Want to read, Currently reading or Finished, and filter the shelf by status. | Should | CR-3 |

## 3.12 Manage User Profile (FR-12)

**Description:** Lets readers view and update their profile.

**Priority:** High

**Trigger / stimulus:** A reader opens "Your profile" and edits it.

**Expected response:** Changes are saved and shown when the profile is reopened.

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-12.1 | The system shall show the reader's current profile: username, description (bio), reading interests, membership date and activity counts. | High | Proposal FR-12, US-12 |
| FR-12.2 | The system shall allow the reader to edit their username (unique), description (up to 500 characters) and up to 10 reading interests. | High | Proposal FR-12, US-12 |
| FR-12.3 | The system shall show saved changes when the profile is reopened. | High | US-12 |
| FR-12.4 | The system shall never show a reader's email address to other readers. | High | Team (privacy) |

## 3.13 Google Books Search and Import (FR-13, added by CR-2)

**Description:** Lets readers find books that are not in the catalog and add them.

**Priority:** Should

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-13.1 | The system shall let users search Google Books when a catalog search is typed, showing cover, title, author and year. | Should | CR-2 |
| FR-13.2 | The system shall let signed-in readers add a Google Books result to the catalog. | Should | CR-2 |
| FR-13.3 | The system shall not create duplicates: a book with the same Google volume, ISBN, or title and author is returned instead of added again. | Should | CR-2 |
| FR-13.4 | When Google Books is unavailable, the system shall show a friendly message and keep the catalog working. | Should | CR-2 |

## 3.14 Free Library and Reader (FR-14, added by CR-5)

**Description:** Lets anyone read public-domain classics in full inside the site.

**Priority:** Should

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-14.1 | The system shall provide a separate "Free library" section listing every book that can be read in full, with search, genre filter and sorting. | Should | CR-5, owner request |
| FR-14.2 | The system shall let anyone, signed in or not, read a free book chapter by chapter, choosing chapters from a list and moving with buttons or the arrow keys. | Should | CR-5 |
| FR-14.3 | The system shall offer at least three reading themes (paper, sepia, night) and four text sizes, remembered by the browser. | Could | CR-5 |
| FR-14.4 | The system shall remember where a reader stopped (chapter and position): on the server for signed-in readers and in the browser for visitors, and continue from there. | Should | CR-5 |
| FR-14.5 | The system shall show a "Continue reading" list of started books to signed-in readers. | Could | CR-5 |
| FR-14.6 | For books still in copyright, the system shall link to Open Library and Google Books instead of showing a reader. | Should | CR-5 |

## 3.15 Likes (FR-15, added by CR-4)

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-15.1 | The system shall let club members like and unlike discussions and replies, once per reader. | Could | CR-4 |
| FR-15.2 | The system shall show the number of likes to everyone. | Could | CR-4 |

## 3.16 Public Reader Pages (FR-16, added by CR-4)

| ID | Requirement | Priority | Source |
|---|---|---|---|
| FR-16.1 | The system shall show a public page for every reader with username, bio, interests, activity counts, books currently being read, clubs and recent reviews. | Could | CR-4 |
| FR-16.2 | The public page shall never include the reader's email address. | Must | CR-4, privacy |

## 3.17 Use Case Specification

The matching use case diagram is in Appendix B (Figures B-1 and B-2).

| Field | Description |
|---|---|
| Use case ID and name | UC-1 Register account |
| Primary actor | Visitor |
| Secondary actors | None |
| Preconditions | The visitor is not signed in. |
| Main flow | 1. Visitor opens "Create an account". 2. Enters username, email, password and confirmation. 3. System validates the data. 4. System creates the account and signs the reader in. 5. Header shows the username. |
| Alternate flows | 3a. Email or username already registered, or password too weak: system shows the error beside the field and keeps the other values. 3b. Passwords do not match: system shows "The two passwords do not match." before sending. |
| Postconditions | An account and an empty profile exist; the reader is signed in. |
| Related requirements | FR-1.1 to FR-1.5, NFR-1 |

| Field | Description |
|---|---|
| Use case ID and name | UC-2 Sign in |
| Primary actor | Visitor with an account |
| Secondary actors | None |
| Preconditions | The visitor has an account and is signed out. |
| Main flow | 1. Visitor opens "Sign in". 2. Enters email and password. 3. System checks the credentials. 4. System signs the reader in and returns to the page they came from. |
| Alternate flows | 3a. Wrong email or password: system shows "Invalid email or password." and offers "Create an account with this email". |
| Postconditions | The reader is signed in; reader features are available. |
| Related requirements | FR-2.1 to FR-2.5 |

| Field | Description |
|---|---|
| Use case ID and name | UC-3 Browse and search books |
| Primary actor | Visitor or reader |
| Secondary actors | Open Library Covers (images) |
| Preconditions | None |
| Main flow | 1. User opens the home page. 2. Types a title or author, or picks a genre and sort order. 3. System shows matching books with covers. 4. User opens a book to see details, ratings and reviews. |
| Alternate flows | 3a. Nothing matches: system shows "No books found." with "Reset filters". 3b. A cover fails to load: system shows a typographic cover. |
| Postconditions | None (read only). |
| Related requirements | FR-3.1 to FR-3.5, FR-4.1 to FR-4.3, NFR-2 |

| Field | Description |
|---|---|
| Use case ID and name | UC-4 Create book club |
| Primary actor | Reader |
| Secondary actors | None |
| Preconditions | The reader is signed in. |
| Main flow | 1. Reader opens "Start a reading circle". 2. Enters name and description, optionally picks a first book (a live preview shows the club card). 3. System validates and creates the club. 4. System opens the new club page; the reader is its founder. |
| Alternate flows | 1a. Not signed in: system sends the visitor to sign in first. 3a. Name already used or description missing: system shows the error. |
| Postconditions | The club exists with the creator as founder and first member. |
| Related requirements | FR-5.1 to FR-5.5 |

| Field | Description |
|---|---|
| Use case ID and name | UC-5 Join book club |
| Primary actor | Reader |
| Secondary actors | None |
| Preconditions | The reader is signed in and not yet a member. |
| Main flow | 1. Reader opens the club list or a club page. 2. Presses "Join". 3. System records the membership. 4. Member count and the "Member" stamp update; posting is enabled. |
| Alternate flows | 2a. Not signed in: system asks the visitor to sign in. 3a. Already a member: system reports it and changes nothing. |
| Postconditions | The reader is a member of the club. |
| Related requirements | FR-6.1 to FR-6.5 |

| Field | Description |
|---|---|
| Use case ID and name | UC-6 Start a discussion and reply |
| Primary actor | Club member |
| Secondary actors | Other members (readers of the thread) |
| Preconditions | The reader is a member of the club. |
| Main flow | 1. Member writes in "Start a discussion" and publishes. 2. System shows the post at the top of the list. 3. Another member opens the thread page and writes in "Add a reply". 4. System shows the reply under the discussion. 5. Members may like posts and replies. |
| Alternate flows | 1a. Not a member: the writing box is not shown; the API refuses posting (403). 1b. Empty text or too long: system refuses with a message. |
| Postconditions | The discussion and replies are stored and visible to everyone. |
| Related requirements | FR-7.1 to FR-7.4, FR-8.1 to FR-8.3, FR-15.1 to FR-15.2, NFR-5 |

| Field | Description |
|---|---|
| Use case ID and name | UC-7 Rate and review a book |
| Primary actor | Reader |
| Secondary actors | None |
| Preconditions | The reader is signed in and has not reviewed this book. |
| Main flow | 1. Reader opens a book page. 2. Chooses 1 to 5 stars and writes a review. 3. System saves the review. 4. The review appears and the average rating updates. |
| Alternate flows | 2a. No rating chosen or empty text: the publish button stays disabled. 3a. Already reviewed: the reader edits the existing review instead. |
| Postconditions | The review is stored and shown on the book page. |
| Related requirements | FR-9.1 to FR-9.4, NFR-5 |

| Field | Description |
|---|---|
| Use case ID and name | UC-8 Recommend a book |
| Primary actor | Reader |
| Secondary actors | Receiving reader or club members |
| Preconditions | The reader is signed in. |
| Main flow | 1. Reader opens a book page. 2. Chooses "A reader" (types a username) or "One of my clubs". 3. Optionally writes why. 4. Presses "Send recommendation". 5. System validates the user and book and saves it. 6. System confirms "Recommendation sent to ...". |
| Alternate flows | 5a. Unknown username or own username: system shows the error beside the field. |
| Postconditions | The recommendation appears in the recipient's "Received" list and the sender's "Sent" list. |
| Related requirements | FR-10.1 to FR-10.4 (sequence diagram, Figure B-11) |

| Field | Description |
|---|---|
| Use case ID and name | UC-9 Manage reading list |
| Primary actor | Reader |
| Secondary actors | None |
| Preconditions | The reader is signed in. |
| Main flow | 1. Reader presses "Save to my shelf" on a book. 2. System adds it as "Want to read". 3. Reader opens "My shelf", changes the status or presses "Remove". 4. System saves the change. |
| Alternate flows | 1a. Not signed in: the button reads "Sign in to save". 2a. Already saved: system reports it. |
| Postconditions | The reading list reflects the reader's choices. |
| Related requirements | FR-11.1 to FR-11.4 (state diagram, Figure B-6) |

| Field | Description |
|---|---|
| Use case ID and name | UC-10 Manage profile |
| Primary actor | Reader |
| Secondary actors | Other readers (view the public page) |
| Preconditions | The reader is signed in. |
| Main flow | 1. Reader opens "Your profile" (borrower's card). 2. Presses "Edit profile". 3. Changes username, bio and interests. 4. Presses "Save profile". 5. System saves and shows "Your profile is saved." |
| Alternate flows | 4a. Username taken or too long: system shows the error. |
| Postconditions | The new details appear on the profile and the public reader page. |
| Related requirements | FR-12.1 to FR-12.4, FR-16.1 to FR-16.2 |

| Field | Description |
|---|---|
| Use case ID and name | UC-11 Read a free classic |
| Primary actor | Visitor or reader |
| Secondary actors | None (texts are stored with the system) |
| Preconditions | The book is in the free library. |
| Main flow | 1. User opens "Free library" and presses "Read now" (or "Start reading" on a book page). 2. System opens chapter 1, or the saved place. 3. User reads, changes chapter, theme or text size. 4. System saves the place as the user reads. |
| Alternate flows | 1a. Book still in copyright: the book page shows Open Library and Google Books links instead. 4a. Visitor: the place is saved in the browser only. |
| Postconditions | The reading place is saved; signed-in readers see the book under "Continue reading". |
| Related requirements | FR-14.1 to FR-14.6 |

| Field | Description |
|---|---|
| Use case ID and name | UC-12 Add a book from Google Books |
| Primary actor | Reader |
| Secondary actors | Google Books API |
| Preconditions | The reader is signed in; a Google Books API key is configured. |
| Main flow | 1. Reader searches the collection. 2. Presses "Search Google Books for ...". 3. System shows Google's results. 4. Reader presses "Add to the collection". 5. System saves the book (or returns the existing copy). 6. The result shows "In the collection · Open ...". |
| Alternate flows | 3a. Google unavailable: system shows a friendly message. 4a. Visitor: the button reads "Sign in to add". |
| Postconditions | The book is in the catalog and can be reviewed, saved and discussed. |
| Related requirements | FR-13.1 to FR-13.4 |

## 3.18 User Stories and Acceptance Criteria

User stories US-01 to US-12 are the ones submitted with the proposal; each acceptance criterion is written as Given / When / Then. "Tracker key" is the matching Trello card.

| ID | User story | Acceptance criteria | Priority | Tracker key |
|---|---|---|---|---|
| US-01 | As a visitor, I want to register using an email address and password, so that I can join the reading community. | Given I am signed out, when I submit a username, email and password, then an account is created and I am signed in. Given an email is already registered, when I register with it, then I see "This email is already registered." | Must | Trello FR-01 |
| US-02 | As a registered reader, I want to log in with my email and password, so that I can access my account. | Given valid credentials, when I sign in, then my username appears in the header. Given invalid credentials, when I sign in, then I see "Invalid email or password." Given I am signed in, when I open My shelf, then I can use reader features. | Must | Trello FR-02 |
| US-03 | As a visitor, I want to browse book information, so that I can explore interesting titles. | Given the home page, when it loads, then the catalog shows available books. Given a book, when I open it, then I see title, author, genre and description. Given a book page, when I press "Back to collection", then I return to the catalog. | Must | Trello FR-03 |
| US-04 | As a visitor, I want to search books by title or author, so that I can find a specific book. | Given the catalog, when I type a title or author, then matching books are shown. Given a search with no matches, when results load, then I see "No books found." | Must | Trello FR-04 |
| US-05 | As a registered reader, I want to create a book club, so that I can gather readers with shared interests. | Given I am signed out, when I try to create a club, then I am asked to sign in. Given I am signed in, when I submit a name and description, then the club is created and appears in the club list. | Must | Trello FR-05 |
| US-06 | As a registered reader, I want to join an existing book club, so that I can participate in its discussions. | Given I am signed in, when I press "Join" on a club, then I am recorded as a member and can view and post in its discussions. | Must | Trello FR-06 |
| US-07 | As a book club member, I want to start a discussion post, so that I can exchange ideas about a book. | Given I am a member, when I publish a discussion, then it appears in that club. Given I am not a member, when I try to post, then posting is refused. | Must | Trello FR-07 |
| US-08 | As a book club member, I want to comment on existing discussions, so that I can respond to other readers. | Given I am a member, when I post a reply, then it appears in that discussion and other members can see it. | Must | Trello FR-08 |
| US-09 | As a registered reader, I want to rate and review a book, so that I can share my opinion. | Given I am signed in, when I choose 1 to 5 stars and write a review, then the rating and review appear on the book page. | Must | Trello FR-09 |
| US-10 | As a registered reader, I want to recommend a book to others, so that I can help people discover books. | Given a book, when I send it to a reader with an optional message, then the recommendation appears in that reader's "Received" list. | Must | Trello FR-10 |
| US-11 | As a registered reader, I want to manage my personal reading list, so that I can save books for later. | Given a book, when I save it, then it appears on My shelf. Given a saved book, when I remove it, then it disappears from My shelf. | Must | Trello FR-11 |
| US-12 | As a registered reader, I want to update my profile and reading interests, so that my profile reflects my preferences. | Given my profile, when I edit username, description and interests and save, then the changes appear when I reopen the profile. | Must | Trello FR-12 |
| US-13 | As a reader, I want to read classic books for free inside the site, so that I can read before I discuss. | Given a free book, when I press "Read now", then the first chapter opens. Given I stopped in chapter 5, when I reopen the book, then it continues from chapter 5 at the same place. | Should | CR-5 |
| US-14 | As a reader, I want to add a book I cannot find from Google Books, so that the catalog covers what my club reads. | Given a search with no catalog match, when I search Google Books and press "Add to the collection", then the book is added once and opens in the catalog. | Should | CR-2 |
| US-15 | As a club member, I want to like posts and replies, so that I can show agreement without writing. | Given I am a member, when I press the heart on a post, then the like count increases by one and pressing again removes my like. | Could | CR-4 |
| US-16 | As a reader, I want to see other readers' profiles, so that I can find people with similar tastes. | Given a username in a discussion, when I open it, then I see that reader's bio, interests, clubs and reviews but not their email. | Could | CR-4 |

# 4. External Interface Requirements

## 4.1 User Interfaces

- Responsive layout from 375 pixel phones to wide desktop screens; on screens under 900 pixels the navigation becomes a menu button.
- Consistent design: ivory, oxblood and brass colours; EB Garamond for reading text, Libre Franklin for interface text; real book covers in fixed frames, never cropped.
- Main navigation: Discover, Free library, Clubs, My shelf, Reader picks, plus the account button.
- Accessibility aims at WCAG 2.1 AA: every form field has a visible label, all controls work with the keyboard, focus is always visible, a "Skip to content" link is provided, page titles follow the page heading, and readers who ask their system for reduced motion get a calm version without animations.
- Feedback: loading skeletons while data loads, clear success and error messages, confirmation before deleting.
- Screenshots of the delivered interface follow.

![Figure 4-1. Home page with the opening scene and book shelf](screenshots/01_home.png)

![Figure 4-2. Free library section](screenshots/03_free_library.png)

![Figure 4-3. Reader showing chapter 1 of Pride and Prejudice](screenshots/04_reader.png)

![Figure 4-4. Book page with free-reading option, ratings and reviews](screenshots/05_book_page.png)

![Figure 4-5. Reading circles (club list)](screenshots/06_clubs.png)

![Figure 4-6. Club page with banner, tabs and discussions](screenshots/07_club_page.png)

![Figure 4-7. Discussion thread with replies and likes](screenshots/08_thread.png)

![Figure 4-8. Public reader page (borrower's card)](screenshots/09_reader_profile.png)

![Figure 4-9. Sign-in page](screenshots/10_sign_in.png)

## 4.2 Hardware Interfaces

None. The system only needs a device with a web browser and an internet connection.

## 4.3 Software Interfaces

| System / service | Version | Purpose | Data exchanged |
|---|---|---|---|
| SQLite database | 3.53 | Persistent storage of all application data | Users, books, chapters, clubs, posts, reviews, lists |
| Django + Django REST Framework | 6.1 / 3.18 | Backend web framework and REST API | JSON requests and responses |
| Simple JWT | 5.5 | Authentication tokens (30-minute access, 7-day refresh, rotation, blacklist) | Tokens |
| Google Books API | v1 | Search and import of books not in the catalog (optional, free key) | Search terms out; book metadata in |
| Open Library Covers API | current | Cover images by ISBN, loaded by the browser | ISBN in URL; image back |
| Standard Ebooks (GitHub) | current | One-time download of public-domain texts (not used at run time) | Book text files |
| Vercel | Hobby plan | Hosts the React frontend at https://books-club-in-a-box.vercel.app | Static files over HTTPS |
| PythonAnywhere | Free plan (Python 3.13) | Hosts the Django API and SQLite file at https://booksclub.pythonanywhere.com | WSGI application |

## 4.4 Communication Interfaces

- HTTPS between the browser and both servers once deployed (HTTP on localhost during development).
- REST over HTTP with JSON bodies; lists are paginated (`count`, `next`, `previous`, `results`, 24 items by default).
- Authentication with `Authorization: Bearer <access token>`; cross-origin requests allowed only from the configured frontend address (CORS).
- No email or SMS notifications in this release.

# 5. Non-Functional Requirements

The measured result of every requirement is recorded in the test report; the summary is shown here.

| ID | Category | Requirement | Verified result |
|---|---|---|---|
| NFR-1 | Security (password security) | The system shall store passwords only as salted cryptographic hashes (PBKDF2-SHA256) and shall never display or return stored passwords. | Pass: stored as pbkdf2_sha256; equal passwords give different hashes; never in API responses |
| NFR-2 | Performance | The system shall display book search results within 3 seconds for at least 95% of requests with 50 concurrent users. | Pass: 95% within 0.11 s (1,434 requests, 0 failures) |
| NFR-3 | Usability | The system shall provide clearly labelled navigation for browsing books, searching, joining clubs and accessing discussions; a new user should register, find a book and join a club within 5 minutes without training. | Pass: labelled navigation verified by automated test and manual review |
| NFR-4 | Reliability / Availability | The deployed system shall target at least 99% monthly availability, excluding planned maintenance. | Deployed 2026-11-30; monthly availability to be measured with an uptime monitor (Appendix C) |
| NFR-5 | Reliability (data reliability) | A successfully submitted review or discussion post shall remain available after the user signs out and signs in again. | Pass: verified with real sign-out and sign-in |
| NFR-6 | Scalability | The system shall support at least 100 concurrent active users with request failures not exceeding 1%. | Pass: 3,766 requests, 0 failures, 95% within 0.65 s |
| NFR-7 | Portability / Compatibility | The system shall support the latest stable versions of Google Chrome, Mozilla Firefox and Microsoft Edge. | Chrome 158 and Edge 158 pass; latest Firefox to be confirmed (Appendix C) |
| NFR-8 | Maintainability | Authentication, catalog, clubs, discussions, reviews and reading lists shall be separate modules, each with its own automated tests. | Pass: six separate Django apps; 98 backend and 33 frontend tests |
| NFR-9 | Security (access control) | Access tokens shall expire after 30 minutes; only authors may edit or delete their posts, comments and reviews; only members may post in a club. | Pass: covered by automated tests |
| NFR-10 | Backup and Recovery | The database should be backed up at least daily once deployed, with a restore time under 4 hours. | Planned with deployment (copy of the SQLite file) |

# 6. Other Requirements

**Legal and regulatory:** Only public-domain texts are shown in full (Standard Ebooks editions, CC0); copyrighted books link to external sites. Google Books data is used within the Google APIs Terms of Service. Readers' email addresses are private and never shown to other readers. Passwords are hashed (NFR-1).

**Data requirements:** Accounts and their content are kept until the reader or an administrator deletes them; deleting an account removes its profile, reviews, posts, comments, likes, lists and reading progress. The catalog and free texts are reloaded by the `seed_books` command and never duplicated.

**Localization:** English only. Dates follow the reader's browser locale (for example "29 Nov 2026"); times are shown relatively ("2 hours ago").

**Documentation and training:** README with installation, configuration and execution instructions; backend setup and API reference; test report; this SRS; tools and technologies document. No training is needed for readers.

**Deployment and support:** Frontend on Vercel (https://books-club-in-a-box.vercel.app) and backend with the SQLite database on PythonAnywhere (https://booksclub.pythonanywhere.com), both on free plans; the steps are in `docs/DEPLOYMENT.md`. The project team maintains the system until the end of the course.

# 7. Development Methodology and Tools

## 7.1 Software Process Model

**Model followed:** Incremental.

**Reason for choice:** The requirements were fixed early (proposal, user stories, Trello), but the backend arrived from a teammate and had to be audited and connected first. Building in small increments let each part be tested before the next was added, and let the team add approved changes (such as the free library) without disturbing working features.

**Iteration length:** One increment per phase, usually one to two days.

**Increments delivered:** (1) project recovery and configuration, (2) backend corrections and catalog, (3) accounts, (4) connecting every page to the API, (5) Google Books search, redesign with likes and public profiles, (6) testing against every requirement, (7) free library and reader, (8) documentation and deployment.

**Ceremonies and artifacts:** Requirements recorded as Trello cards (FR-01 to FR-12, NFR-01 to NFR-08); a review and owner approval at the end of every increment; a progress log and a decisions log kept in the repository; test report per phase.

**How this SRS is used:** Each requirement ID maps to a Trello card and to automated tests (Appendix A). Changes are recorded as change requests (Section 11).

## 7.2 Tools Used

| Purpose | Tool | How it is used in this project |
|---|---|---|
| Project and task tracking | Trello | One card per requirement (FR-01 to FR-12, NFR-01 to NFR-08) |
| Documentation | Google Docs / Google Drive; Markdown files in the repository | Proposal, user stories and shared documents; setup guide, progress log, test report |
| Version control | Git with GitHub | Commits per increment; the submission repository |
| UML and design | draw.io (diagrams.net) | The eight proposal diagrams; updated diagrams in the same style (Appendix B) |
| UI/UX design | Not used (designed directly in code) | The interface was designed and reviewed in the browser |
| Code editor | Visual Studio Code | Writing and running the code |
| Testing | Django test runner, Vitest, Testing Library, Postman, custom load-test script | Unit and acceptance tests, API checks, load tests |
| CI/CD | Vercel automatic deployment from GitHub | Builds and publishes the frontend after each push (live since 2026-11-30) |
| Communication | WhatsApp | Daily team communication |

## 7.3 Requirement Tracking in the Tool

Each requirement ID maps to a Trello card with the same ID (for example FR-01 to card "FR-01 User Registration"). Changes to approved requirements follow the change process in Section 11 and are recorded in Document Control and the change request log.

# 8. Risk Analysis

Risks are rated for likelihood and impact (Low, Medium or High) and were reviewed at the end of every increment.

| ID | Category | Risk | Likelihood | Impact | Mitigation plan | Owner |
|---|---|---|---|---|---|---|
| R-1 | Requirements | Scope grows during development (for example new reading features). | High | Medium | Every addition goes through a change request and owner approval; core FR-01 to FR-12 delivered first. | ROLE_PM |
| R-2 | Schedule | Tasks take longer than estimated and the deadline slips. | Medium | High | Small increments, each finished and tested before the next. | ROLE_PM |
| R-3 | Budget / Cost | A needed service is not free. | Low | Medium | Only free tools and free hosting plans chosen; costs reviewed before adoption. | ROLE_PM |
| R-4 | Technical | SQLite cannot handle many simultaneous writes. | Medium | High | WAL mode, immediate write locks and a 20-second busy wait; load tested with 100 users (0 failures). | ROLE_TECH |
| R-5 | Integration | Google Books limits or changes its service (keyless quota is 0; previews show only a few pages). | High | Medium | Free key in an environment variable; friendly fallback; full texts taken from Standard Ebooks and stored locally instead of Google previews. | ROLE_TECH |
| R-6 | Security | Unauthorized access, leaked keys or vulnerable code. | Medium | High | Hashed passwords, short-lived tokens, permission checks with tests, secrets only in environment variables, repository scanned before every push. | ROLE_TECH |
| R-7 | Resource / People | A team member becomes unavailable. | Medium | Medium | Shared repository, written setup guide, progress and decisions logs. | ROLE_PM |
| R-8 | Quality | Defects reach the submitted version. | Medium | High | 131 automated tests, acceptance test per requirement, browser checks before each release. | ROLE_QA |
| R-9 | Communication | Misunderstanding between the instructor and the team about expectations. | Medium | Medium | Requirements documented and traced; SRS follows the course template. | ROLE_PM |
| R-10 | Legal / Compliance | Copyrighted material shown without permission. | Low | High | Only public-domain texts are readable; copyrighted books link out. | ROLE_DOCS |
| R-11 | Operational | Free hosting downtime or data loss after deployment. | Low | High | Daily copy of the SQLite file; uptime monitoring; quick redeploy instructions. | ROLE_TECH |
| R-12 | Business / Market | Readers find the site uninteresting and do not engage. | Medium | Medium | Free library, likes, public profiles and a polished interface; demo content seeded for first impressions. | ROLE_PM |

# 9. Data Requirements

## 9.1 Data Entities

The ER diagram is in Appendix B (Figure B-8).

| Entity | Description | Key attributes | Retention period |
|---|---|---|---|
| User | Registered person using the system | id, username, email, password hash, date joined | Until the account is deleted |
| Profile | Extra reader details | user, bio, interests | Same as the user |
| Book | A book in the catalog | id, title, author, genre, description, cover URL, ISBN, year, source, free-text fields | Permanent (catalog) |
| Chapter | One chapter of a free book | book, number, title, cleaned HTML content, word count | Permanent (reloaded by seed_books) |
| BookClub | A reading circle | id, name, description, creator, current book | Until deleted by its creator |
| Membership | A reader's membership of a club | user, club, role, joined date | Until the reader leaves |
| Discussion | A post in a club | club, author, title, content, dates | Until deleted by its author or the club is deleted |
| Comment | A reply to a discussion | discussion, author, content, dates | Same as the discussion |
| DiscussionLike / CommentLike | One reader's like | post or reply, user | Until removed |
| Review | A rating and review | book, user, rating, text, date | Until deleted by its author |
| Recommendation | A book recommended to a reader or club | from user, to user or club, book, message | Until the account is deleted |
| ReadingListItem | A saved book | user, book, status, added date | Until removed |
| ReadingProgress | Where a reader stopped in a free book | user, book, chapter, position | Until the account is deleted |

## 9.2 Data Rules

**Validation:** Usernames 2 to 40 characters and unique ignoring capitals; email required, valid and unique ignoring capitals; passwords pass Django's validators; club names unique, up to 80 characters, description required; discussions up to 2000 and comments up to 1000 characters, never empty; ratings 1 to 5; reviews up to 2000 characters; bio up to 500 characters; up to 10 interests; reading position between 0 and 1; one review, one shelf entry and one like per reader per item.

**Privacy:** Only the username, bio, interests, clubs, reviews and books being read are public; email addresses are never shown to other readers. No tracking or analytics services are used.

**Backup and archiving:** During development the database file is excluded from Git. Once deployed, the SQLite file should be copied daily, and a restore should be tested before submission.

**Migration:** The schema is created with `python manage.py migrate`; catalog, free texts and optional demo content are loaded with `seed_books` and `seed_demo`. No data is migrated from other systems.

# 10. Acceptance Criteria and Release Plan

## 10.1 Acceptance Criteria

- All "Must have" requirements are implemented and pass their test cases: achieved (Appendix A).
- No open critical or high-severity defects: achieved; every defect found during testing was fixed and is covered by a test.
- Non-functional targets in Section 5 are met in a test environment: achieved for NFR-1, 2, 3, 5, 6, 8 and 9; NFR-4, NFR-7 (latest Firefox) and NFR-10 are completed with deployment.
- The client signs off after the user acceptance test: pending (Section 12).

## 10.2 Milestones

| Phase | Deliverable | Target date | Exit criteria |
|---|---|---|---|
| Requirements | Proposal, user stories, Trello board | Before 2026-11-24 | Submitted to the instructor |
| Design | Eight UML and system diagrams | Before 2026-11-24 | Included in the proposal |
| Development | Increments 1 to 5 (backend, accounts, pages, Google Books, redesign) | 2026-11-24 to 2026-11-27 | Each increment tested and approved |
| Testing | Test report and acceptance tests | 2026-11-29 | All Must requirements pass |
| Development | Free library and reader (CR-5) | 2026-11-30 | Tests pass, browser check done |
| Documentation | SRS, README, tools document | 2026-11-30 | Follows the course template |
| Release | Deployment to Vercel and PythonAnywhere; GitHub submission | 2026-11-30 | Live site checked page by page; repository public and accessible to the instructor |

# 11. Change Management

1. The requester (team member or instructor) describes the change and the reason.
2. The team analyses the impact on scope, schedule, cost and risk.
3. The product owner approves, rejects or defers the change.
4. If approved, this SRS is updated and the version is recorded in Document Control.
5. The change is added to the plan and communicated to the whole team.

| CR ID | Date | Requested by | Description | Impact | Decision |
|---|---|---|---|---|---|
| CR-1 | 2026-11-24 | Project team | Use the existing Python/Django backend with SQLite instead of the earlier Node.js, Express and PostgreSQL plan | Scope unchanged; schedule saved | Approved |
| CR-2 | 2026-11-24 | Project team | Add Google Books search and import (the proposal had listed third-party book data as out of scope) | Scope increased; free API key needed | Approved |
| CR-3 | 2026-11-24 | Project team | Keep reading statuses (Want to read, Currently reading, Finished) on the reading list (the proposal had excluded reading-progress tracking) | Small scope increase | Approved |
| CR-4 | 2026-11-27 | Project team | Redesign the interface; add likes and public reader pages | Scope increased; no cost | Approved |
| CR-5 | 2026-11-30 | Project team | Replace Google's limited previews with a free library of 49 public-domain classics readable in full, with saved reading place | Scope increased; 20 classics added to the catalog | Approved |
| CR-6 | 2026-11-30 | Project team | Host the frontend on Vercel and the Django + SQLite backend on PythonAnywhere (free plans) | Deployment defined; no cost | Approved |

# 12. Approval and Sign-off

| Name | Role | Signature | Date |
|---|---|---|---|
| Muhammad Umer Mehmood | Course instructor (client / product owner) | | |
| Muhammad Hayyan | ROLE_HAYYAN | | |
| Sharjeel Mahmood | ROLE_SHARJEEL | | |
| Nasir Jafri | ROLE_NASIR | | |

# Appendices

## Appendix A: Requirements Traceability Matrix

Test case IDs refer to automated tests in the repository: "TC-FRnn" is the acceptance test `test_FRnn_...` in `backend/config/tests_requirements.py`; other names are test files. All statuses were verified on 2026-11-29 and 2026-11-30.

| Requirement ID | Business need | Design reference | Test case ID | Status |
|---|---|---|---|---|
| FR-1.1 to FR-1.5 | Readers can join the community | accounts app: RegisterSerializer; Register page | TC-FR01; accounts/tests.py; auth.test.jsx | Verified |
| FR-2.1 to FR-2.5 | Secure access to reader features | accounts: LoginView, LogoutView, JWT; api.js token renewal | TC-FR02; accounts/tests.py; auth.test.jsx | Verified |
| FR-3.1 to FR-3.5 | Discover books | books: BookListView, BookDetailView; Collection, BookDetail | TC-FR03; books/tests.py; pages.test.jsx | Verified |
| FR-4.1 to FR-4.3 | Find a specific book | books: search filter; Collection search | TC-FR04; pages.test.jsx; load test | Verified |
| FR-5.1 to FR-5.5 | Gather readers around interests | clubs: ClubListCreateView; CreateClub page | TC-FR05; clubs/tests.py | Verified |
| FR-6.1 to FR-6.5 | Take part in clubs | clubs: join, leave, members; ClubDetail | TC-FR06; clubs/tests.py; pages.test.jsx | Verified |
| FR-7.1 to FR-7.4 | Structured discussion | discussions: ClubDiscussionListCreateView; ClubDiscussion | TC-FR07; discussions/tests.py; pages.test.jsx | Verified |
| FR-8.1 to FR-8.3 | Respond to other readers | discussions: CommentListCreateView; Thread page | TC-FR08; discussions/tests.py; pages.test.jsx | Verified |
| FR-9.1 to FR-9.4 | Share opinions | reviews: Review views; BookDetail reviews | TC-FR09; reviews/tests.py; pages.test.jsx | Verified |
| FR-10.1 to FR-10.4 | Help others discover books | reviews: Recommendation views; RecommendForm | TC-FR10; reviews/tests.py; pages.test.jsx | Verified |
| FR-11.1 to FR-11.4 | Save books for later | readinglist: ReadingList views; Shelf page | TC-FR11; readinglist/tests.py; pages.test.jsx | Verified |
| FR-12.1 to FR-12.4 | Profile reflects preferences | accounts: MeView, ReaderProfileView; Profile page | TC-FR12; accounts/tests_profile.py; auth.test.jsx | Verified |
| FR-13.1 to FR-13.4 | Cover books missing from the catalog | books: ExternalSearchView, ImportBookView; GoogleSearch | books/tests.py (Google tests); pages.test.jsx | Verified |
| FR-14.1 to FR-14.6 | Read before discussing | books: Chapter, chapters API; readinglist: ReadingProgress; FreeLibrary, Reader | books/tests_free.py; free.test.jsx | Verified |
| FR-15.1 to FR-15.2 | Quick reactions | discussions: like views | discussions/tests_likes.py; pages.test.jsx | Verified |
| FR-16.1 to FR-16.2 | Find like-minded readers | accounts: ReaderProfileView; ReaderPage | accounts/tests_profile.py; pages.test.jsx | Verified |
| NFR-1 | Protect accounts | Django PBKDF2 password hashing | TC-NFR01 | Verified |
| NFR-2 | Fast search | Indexed queries, pagination | Load test nfr02 (results folder) | Verified |
| NFR-3 | Easy to use | Labelled navigation, forms and tabs | NFR-03 usability test (pages.test.jsx) | Verified |
| NFR-4 | Always available | Hosting plan (Section 6) | Uptime monitor after deployment | Open (Appendix C) |
| NFR-5 | Content is never lost | SQLite persistence | TC-NFR05 | Verified |
| NFR-6 | Class-sized audience | WAL mode, Waitress server | Load test nfr06 (results folder) | Verified |
| NFR-7 | Works in common browsers | Standard web platform features | Headless Chrome/Edge checks; test-evidence screenshots | Partly verified (Appendix C) |
| NFR-8 | Easy to change and test | One Django app per feature | TC-NFR08 | Verified |
| NFR-9 | Only allowed actions | Permission classes, token lifetimes | discussions, reviews, clubs tests | Verified |
| NFR-10 | Recoverable data | Daily SQLite copy | Restore test after deployment | Open (Appendix C) |

## Appendix B: Analysis Models

The proposal's original diagrams were drawn in draw.io (diagrams.net). Where the delivered system differs, an updated diagram in the same style follows; both versions are kept so the evolution is visible.

| Diagram | Purpose | Related SRS section | Tool | File |
|---|---|---|---|---|
| B-1 Use case (original) | Actors and their actions as proposed | 2.3, 3.17 | draw.io | diagrams/original_01_use_case.png |
| B-2 Use case (as built) | Actors and actions including approved additions | 2.3, 3.17 | Drawn for this SRS | diagrams/updated_use_case.png |
| B-3 Context (original) | System boundary as proposed | 2.1 | draw.io | diagrams/original_06_context.png |
| B-4 Context (as built) | System boundary with external services | 2.1, 4.3 | Drawn for this SRS | diagrams/updated_context.png |
| B-5 State (original) | Reading list as proposed | 3.11 | draw.io | diagrams/original_05_state_reading_list.png |
| B-6 State (as built) | Reading list with statuses | 3.11 | Drawn for this SRS | diagrams/updated_state.png |
| B-7 Class (as built) | Classes and associations | 9 | Drawn for this SRS | diagrams/updated_class.png |
| B-8 ER | Database tables and keys | 9.1 | Drawn for this SRS | diagrams/er_diagram.png |
| B-9 Component (as built) | Frontend and backend modules | 2.1, NFR-8 | Drawn for this SRS | diagrams/updated_component.png |
| B-10 Deployment (as built) | Hosting layout | 2.4, 6 | Drawn for this SRS | diagrams/updated_deployment.png |
| B-11 Sequence | Recommending a book (unchanged) | 3.10, 4.3 | draw.io | diagrams/original_03_sequence_recommend.png |
| B-12 Activity | Reader workflow (unchanged) | 3 | draw.io | diagrams/original_04_activity_reader.png |
| B-13 Class (original) | Conceptual model as proposed | 9 | draw.io | diagrams/original_02_class.png |
| B-14 Component (original) | Modules as proposed | 2.1 | draw.io | diagrams/original_07_component.png |
| B-15 Deployment (original) | Hosting as proposed | 2.4 | draw.io | diagrams/original_08_deployment.png |

![Figure B-1. Use case diagram (original proposal)](diagrams/original_01_use_case.png)

![Figure B-2. Use case diagram (as built)](diagrams/updated_use_case.png)

![Figure B-3. Context diagram (original proposal)](diagrams/original_06_context.png)

![Figure B-4. Context diagram (as built)](diagrams/updated_context.png)

![Figure B-5. State diagram: reading list (original proposal)](diagrams/original_05_state_reading_list.png)

![Figure B-6. State diagram: reading list (as built)](diagrams/updated_state.png)

![Figure B-7. Class diagram (as built)](diagrams/updated_class.png)

![Figure B-8. ER diagram (SQLite database)](diagrams/er_diagram.png)

![Figure B-9. Component diagram (as built)](diagrams/updated_component.png)

![Figure B-10. Deployment diagram (as built)](diagrams/updated_deployment.png)

![Figure B-11. Sequence diagram: recommending a book](diagrams/original_03_sequence_recommend.png)

![Figure B-12. Activity diagram: reader workflow](diagrams/original_04_activity_reader.png)

![Figure B-13. Class diagram (original proposal)](diagrams/original_02_class.png)

![Figure B-14. Component diagram (original proposal)](diagrams/original_07_component.png)

![Figure B-15. Deployment diagram (original proposal)](diagrams/original_08_deployment.png)

## Appendix C: Open Issues (TBD List)

| # | Issue | Owner | Due date | Status |
|---|---|---|---|---|
| 1 | Confirm each team member's role (cover page and Section 12) | Project team | 2026-11-30 | Closed |
| 2 | Update Firefox to the latest version and repeat the browser check (NFR-7) | ROLE_QA | Before submission | Open |
| 3 | Deploy to Vercel and PythonAnywhere and check the live site (https://books-club-in-a-box.vercel.app) | ROLE_TECH | 2026-11-30 | Closed |
| 4 | Start uptime monitoring of the live site to measure NFR-4 | ROLE_TECH | After deployment | Open |
| 5 | Set up a daily copy of the live SQLite database and test one restore (NFR-10) | ROLE_TECH | After deployment | Open |
| 6 | Instructor sign-off (Section 12) | Course instructor | After submission | Open |
