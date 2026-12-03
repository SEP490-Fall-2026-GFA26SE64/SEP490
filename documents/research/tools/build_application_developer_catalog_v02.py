"""Build catalog v0.2 from v0.1: independent module wording + traceability matrix.

What changes versus v0.1
- Module description and learningOutcomes are rewritten in independent wording. In v0.1 they
  repeated the skill outcome sentences verbatim and a template containing the skill researchFocus,
  which made both text matching and blind relevance judging a copy-matching exercise.
- Module ids, titles, knowledge levels, scopes and teaching bindings are kept, so profiles,
  requirements and the 50 gold profiles stay valid. Module revision becomes 2.
- traceability.json / TRACEABILITY_MATRIX.md record, per skill, requirement, prerequisite and module,
  which external source supports it and whether the link is source-backed or a team decision.

Never writes reviewer identities, approvals or relevance labels. Refuses to overwrite a frozen catalog.
"""
from pathlib import Path
import json, hashlib, shutil, re

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / 'data/rq1/application-developer-v0.1'
OUT = ROOT / 'data/rq1/application-developer-v0.2'
CONTENT_VERSION = 'research-ad-0.2'
ACCESSED = '2026-12-03'

# ---------------------------------------------------------------------------
# Sources (accessed 2026-12-03). basis: PAGE_READ = page content read; INDEX_ONLY = only the
# index entry (title and one-line description) was read; TITLE_ONLY = only the skill title was read.
# ---------------------------------------------------------------------------
NEW_SOURCES = {
    'DDAT-SWDEV': {'title': 'Government Digital and Data Profession Capability Framework: Software developer role',
                   'url': 'https://understand-digital-data-roles-skills.service.gov.uk/role/software-developer/',
                   'use': 'Role levels (Junior developer, Developer, Senior developer) and the skill level (Awareness/Working/Practitioner/Expert) expected per role level. Page updated 29 August 2025.',
                   'accessedOn': ACCESSED},
    'DDAT-SKILLS': {'title': 'Government Digital and Data Profession Capability Framework: skills A to Z',
                    'url': 'https://understand-digital-data-roles-skills.service.gov.uk/skills/',
                    'use': 'Skill titles linked from the role page. Only titles were verified; individual skill descriptions were not read.',
                    'accessedOn': ACCESSED},
    'SFIA-PROG': {'title': 'SFIA 9: Programming/software development (PROG)', 'url': 'https://sfia-online.org/en/sfia-9/skills/programming-software-development', 'basis': 'PAGE_READ', 'levels': '2-6', 'accessedOn': ACCESSED},
    'SFIA-TEST': {'title': 'SFIA 9: Functional testing (TEST)', 'url': 'https://sfia-online.org/en/sfia-9/skills/functional-testing', 'basis': 'PAGE_READ', 'levels': '1-6', 'accessedOn': ACCESSED},
    'SFIA-SINT': {'title': 'SFIA 9: Systems integration and build (SINT)', 'url': 'https://sfia-online.org/en/sfia-9/skills/systems-integration-and-build', 'basis': 'PAGE_READ', 'levels': '2-6', 'accessedOn': ACCESSED},
    'SFIA-REQM': {'title': 'SFIA 9: Requirements definition and management (REQM)', 'url': 'https://sfia-online.org/en/sfia-9/skills/requirements-definition-and-management', 'basis': 'PAGE_READ', 'levels': '2-6', 'accessedOn': ACCESSED},
    'SFIA-SWDN': {'title': 'SFIA 9: Software design (SWDN)', 'url': 'https://sfia-online.org/en/sfia-9/skills/software-design', 'basis': 'PAGE_READ', 'levels': '2-6', 'accessedOn': ACCESSED},
    'SFIA-RELM': {'title': 'SFIA 9: Release management (RELM)', 'url': 'https://sfia-online.org/en/sfia-9/skills/release-and-deployment', 'basis': 'INDEX_ONLY', 'levels': None, 'accessedOn': ACCESSED},
    'SFIA-DEPL': {'title': 'SFIA 9: Deployment (DEPL)', 'url': 'https://sfia-online.org/en/sfia-9/skills/deployment', 'basis': 'INDEX_ONLY', 'levels': None, 'accessedOn': ACCESSED},
    'SFIA-CFMG': {'title': 'SFIA 9: Configuration management (CFMG)', 'url': 'https://sfia-online.org/en/sfia-9/skills/configuration-management', 'basis': 'INDEX_ONLY', 'levels': None, 'accessedOn': ACCESSED},
    'SFIA-HCEV': {'title': 'SFIA 9: User experience design (HCEV)', 'url': 'https://sfia-online.org/en/sfia-9/skills/user-experience-design', 'basis': 'INDEX_ONLY', 'levels': None, 'accessedOn': ACCESSED},
    'SFIA-ACIN': {'title': 'SFIA 9: Accessibility and inclusion (ACIN)', 'url': 'https://sfia-online.org/en/sfia-9/skills/accessibility-and-inclusion', 'basis': 'INDEX_ONLY', 'levels': None, 'accessedOn': ACCESSED},
    'SFIA-DBDS': {'title': 'SFIA 9: Database design (DBDS)', 'url': 'https://sfia-online.org/en/sfia-9/skills/database-design', 'basis': 'INDEX_ONLY', 'levels': None, 'accessedOn': ACCESSED},
    'SFIA-SCTY': {'title': 'SFIA 9: Information security (SCTY)', 'url': 'https://sfia-online.org/en/sfia-9/skills/information-security', 'basis': 'INDEX_ONLY', 'levels': None, 'accessedOn': ACCESSED},
    'MDN-CORE': {'title': 'MDN Curriculum (Core modules 1-9 and Extensions)', 'url': 'https://developer.mozilla.org/en-US/curriculum/',
                 'use': 'Core order: 2 Semantic HTML, 5 CSS layout, 6 JavaScript fundamentals, 7 Accessibility, 8 Design for developers, 9 Version control. Extensions: Web APIs, Security and privacy, Testing. The page numbers modules but states no formal prerequisites. Last updated October 2025.',
                 'accessedOn': ACCESSED},
    'OWASP-ASVS5': {'title': 'OWASP Application Security Verification Standard 5.0.0 (30 May 2025)', 'url': 'https://asvs.owasp.org/',
                    'use': 'Security verification scope. Chapter names for validation and access control were not verified on the pages read; cite the standard, not a chapter number.',
                    'accessedOn': ACCESSED},
}

# DDaT skill levels per role level, read from the role page (Junior developer / Developer / Senior developer technical).
DDAT_LEVELS = {
    'Availability and capacity management': ('Awareness', 'Working', 'Working'),
    'Development process optimisation': (None, 'Awareness', 'Working'),
    'Information security': ('Working', 'Practitioner', 'Practitioner'),
    'Modern development standards': ('Working', 'Practitioner', 'Practitioner'),
    'Programming and build (software engineering)': ('Working', 'Practitioner', 'Practitioner'),
    'Prototyping': ('Working', 'Practitioner', 'Practitioner'),
    'Service support': ('Working', 'Working', 'Practitioner'),
    'Systems design': ('Awareness', 'Working', 'Practitioner'),
    'Systems integration': ('Awareness', 'Working', 'Practitioner'),
    'User focus': ('Awareness', 'Practitioner', 'Practitioner'),
}
ROLE_TO_DDAT = {'Junior': 0, 'Middle': 1, 'Senior': 2}
DDAT_ROLE_NAMES = ['Junior developer', 'Developer', 'Senior developer (technical)']
DDAT_RANK = {None: 0, 'Awareness': 1, 'Working': 2, 'Practitioner': 3, 'Expert': 4}
LEVEL_NEEDS = {'FOUNDATION': 1, 'INTERMEDIATE': 2, 'ADVANCED': 3}
# Team convention: highest required knowledge group that is compatible with each DDaT level.
DDAT_RANGE = {1: {'FOUNDATION'}, 2: {'FOUNDATION', 'INTERMEDIATE'}, 3: {'INTERMEDIATE', 'ADVANCED'}, 4: {'ADVANCED'}}

def anchor(name):
    return 'https://understand-digital-data-roles-skills.service.gov.uk/skills/#' + re.sub(r'[^a-z0-9]+', '-', name.lower()).strip('-')

# Per skill: DDaT skills (title match, interpreted by the team), SFIA skills, technical references, why the role needs it (vi).
SKILL_TRACE = {
    'MS-CORE01': (['Programming and build (software engineering)'], ['SFIA-PROG'], [],
                  'Viết và kiểm tra logic chạy được là hoạt động cốt lõi của mọi cấp developer. SFIA PROG mức 2 mô tả việc thiết kế, viết, kiểm tra và refactor chương trình hoặc script đơn giản.'),
    'MS-CORE02': (['Modern development standards'], ['SFIA-CFMG'], ['MDN-CORE'],
                  'Quản lý phiên bản là module Core số 9 của MDN Curriculum. Nó là điều kiện để xác định được bản đã kiểm thử và quay lại bản trước (SFIA CFMG: định danh và kiểm soát cấu hình).'),
    'MS-CORE03': (['User focus'], ['SFIA-REQM'], [],
                  'Chuyển nhu cầu người dùng thành thay đổi kiểm chứng được. SFIA REQM mức 2 mô tả việc dùng kỹ thuật chuẩn để thu thập, đặc tả và ghi lại yêu cầu cho phạm vi đơn giản.'),
    'MS-CORE04': (['Service support', 'Availability and capacity management'], ['SFIA-RELM', 'SFIA-DEPL'], [],
                  'DDaT yêu cầu Developer vận hành dịch vụ mình xây và phát hiện lỗi production. SFIA tách riêng Release management và Deployment. Ánh xạ sang DDaT là diễn giải của nhóm vì DDaT không có skill phát hành riêng.'),
    'MS-FS01': (['Prototyping', 'User focus'], ['SFIA-HCEV'], ['MDN-CORE'],
                'Đặc tả cấu trúc và tương tác giao diện cho một tác vụ người dùng. Tương ứng Prototyping và User focus của DDaT, SFIA HCEV và module Core 8 "Design for developers" của MDN.'),
    'MS-FS02': (['User focus'], ['SFIA-ACIN'], ['MDN-CORE'],
                'Accessibility là module Core 7 của MDN Curriculum. SFIA có skill riêng là Accessibility and inclusion (ACIN).'),
    'MS-FS03': (['Systems design'], ['SFIA-SWDN'], [],
                'Thiết kế giao diện trao đổi giữa các thành phần. SFIA SWDN mức 2 mô tả thiết kế chi tiết cho ứng dụng hoặc thành phần đơn giản. Ở DDaT, Systems design ở mức Awareness với Junior và Practitioner với Senior.'),
    'MS-FS04': (['Programming and build (software engineering)'], ['SFIA-DBDS'], [],
                'Truy xuất và xử lý dữ liệu bằng ngôn ngữ truy vấn. SFIA DBDS bao gồm cơ chế lưu trữ và truy cập dữ liệu. Ánh xạ sang DDaT Programming and build là diễn giải của nhóm.'),
    'MS-FS05': (['Systems integration'], ['SFIA-SINT'], [],
                'DDaT có skill Systems integration (Junior Awareness, Developer Working, Senior Practitioner) và mô tả Senior developer là người tích hợp phần mềm thành dịch vụ hoàn chỉnh. SFIA SINT tương ứng.'),
    'MS-FS06': (['Service support', 'Programming and build (software engineering)'], ['SFIA-PROG'], [],
                'Mô tả vai trò Developer của DDaT nêu việc vận hành dịch vụ và phát hiện lỗi production. SFIA PROG mức 2 bao gồm kiểm tra và sửa đổi chương trình.'),
    'MS-FS07': (['Modern development standards', 'Programming and build (software engineering)'], ['SFIA-TEST'], ['MDN-CORE'],
                'Mô tả Junior developer của DDaT nêu việc thành thạo nhiều loại kiểm thử. SFIA TEST được định nghĩa từ mức 1. MDN có Extension "Testing".'),
    'MS-FS08': (['Modern development standards'], ['SFIA-PROG'], [],
                'Review mã là thực hành của chuẩn phát triển hiện đại. Ánh xạ sang DDaT và SFIA PROG là diễn giải của nhóm vì nguồn đã đọc không nêu tên code review.'),
    'MS-FS09': (['Programming and build (software engineering)'], ['SFIA-PROG'], ['MDN-CORE'],
                'Layout thích ứng là nội dung module Core 5 "CSS layout" của MDN Curriculum.'),
    'MS-FS10': (['Programming and build (software engineering)'], ['SFIA-PROG'], ['MDN-CORE'],
                'Semantic HTML là module Core 2 của MDN Curriculum, đứng trước CSS layout và Accessibility.'),
    'MS-FS11': (['Programming and build (software engineering)'], ['SFIA-PROG'], ['MDN-CORE'],
                'Xử lý request bất đồng bộ dựa trên JavaScript fundamentals (Core 6) và Web APIs (Extension) của MDN.'),
    'MS-FS12': (['Information security'], ['SFIA-SCTY'], ['OWASP-ASVS5'],
                'DDaT yêu cầu Information security ở mức Working với Junior và Practitioner với Developer. Kiểm tra đầu vào thuộc phạm vi xác minh của OWASP ASVS 5.0.0.'),
    'MS-FS13': (['Information security'], ['SFIA-SCTY'], ['OWASP-ASVS5'],
                'Kiểm soát quyền truy cập tài nguyên thuộc Information security của DDaT và phạm vi xác minh của OWASP ASVS 5.0.0.'),
    'MS-FS14': (['Systems design'], ['SFIA-DBDS'], ['PG'],
                'Tài liệu PostgreSQL mô tả transaction gộp nhiều bước thành một thao tác "all-or-nothing". Ánh xạ sang DDaT Systems design là diễn giải của nhóm.'),
    'MS-FS15': (['Modern development standards'], ['SFIA-PROG'], [],
                'SFIA PROG mức 2 nêu rõ việc "amends and refactors" chương trình. Đây là nguồn trực tiếp nhất cho skill này.'),
    'MS-FS16': (['Development process optimisation', 'Modern development standards'], ['SFIA-SINT'], ['GH'],
                'SFIA SINT mức 2 mô tả việc tạo build bằng công cụ tự động và chạy integration test. Tài liệu GitHub Actions mô tả workflow kích hoạt khi push hoặc mở pull request.'),
}

# Prerequisite edges with external support; all others are TEAM_RATIONALE.
PREREQ_SUPPORT = {
    'RQP-002': ('MDN-CORE', 'MDN xếp Semantic HTML (Core 2) trước Accessibility (Core 7).'),
    'RQP-003': ('MDN-CORE', 'MDN xếp Semantic HTML (Core 2) trước Accessibility (Core 7).'),
    'RQP-004': ('MDN-CORE', 'MDN xếp Semantic HTML (Core 2) trước CSS layout (Core 5).'),
    'RQP-005': ('MDN-CORE', 'MDN xếp Semantic HTML (Core 2) trước CSS layout (Core 5).'),
    'RQP-010': ('MDN-CORE', 'MDN xếp JavaScript fundamentals ở Core 6, còn Web APIs ở phần Extensions.'),
    'RQP-021': ('GH', 'GitHub Actions mô tả workflow được kích hoạt bởi push commit hoặc mở pull request, tức là cần thay đổi đã được quản lý phiên bản.'),
    'RQP-030': ('GH', 'Workflow CI gắn với nhánh và sự kiện thay đổi mã nguồn.'),
}

# ---------------------------------------------------------------------------
# Independently worded module text. Outcome i covers the skill outcome code i of the binding.
# Written as learner activities in a scenario; deliberately not copying skill outcome sentences
# or the skill researchFocus phrase. Domain vocabulary (SQL, commit, focus, transaction) is kept.
# ---------------------------------------------------------------------------
MODULE_TEXT = {
 # MS-CORE01 Implement programs and scripts
 '36A294466D67': ('Learners step through a short program that totals a shopping basket, applying quantity limits and a member discount. They predict intermediate values by hand, then compare their predictions with what the program prints.',
   ['Follow if/else decisions and loops over basket lines to predict the final total', 'Choose edge-case baskets, such as an empty basket or the largest permitted quantity, and state what the program should print']),
 '9913EA625E9E': ('Learners write a pricing function for monthly and annual subscription plans from a written rule sheet. The work splits the calculation into small helpers and reports unknown plans and invalid coupon codes as explicit errors.',
   ['Break a plan-pricing rule sheet into small functions that raise clear errors for invalid plans or coupons', 'Exercise zero-month, expired-coupon and unknown-plan inputs while keeping every documented pricing rule intact']),
 'E404CAA61743': ('Learners compare two designs for a promotion engine whose discount rules change every season: a chain of conditionals and a table of rule objects. Recorded failure cases are used to judge which design copes better with new rule combinations.',
   ['Compare a conditional chain with a rule-table design as seasonal promotions are added and combined', 'Argue for one design using recorded failures, runtime cost and the effort needed to add a new promotion']),
 # MS-CORE02 Version control
 '54F0D846F365': ('Learners work in a small repository where a configuration file was overwritten by mistake. They inspect the staging area and the commit log before restoring only the damaged file.',
   ['Describe what a commit records, what a branch points to and how unstaged edits differ from staged ones', 'Restore one wrongly edited file from the last commit while keeping other uncommitted work in place']),
 'F9F7B9FAA3B4': ('Two feature branches change the same checkout discount function in different ways. Learners merge them, settle the conflict so both features keep working, and tidy the commits before opening a pull request.',
   ['Settle a merge conflict in a shared checkout function so that both features still pass their checks', 'Arrange commits into a readable sequence and mark which commit was tested before asking for review']),
 '49A8B9DC554E': ('A security fix must reach two supported release lines while new work continues on the main branch. Learners compare release branches with trunk-based development and tags for this situation.',
   ['Propose a branching and tagging scheme that lets an urgent fix ship to several supported versions', 'Assess the risk of missed back-ports, unclear provenance and failed reverts in each scheme']),
 # MS-CORE03 Requirements
 '070396F558FD': ('Learners turn a short user request about changing a password into a structured specification. They list who acts, what is entered and what the system returns, then write concrete examples a tester could check.',
   ['List the user roles, data entered and system responses in a short feature request', 'Write given/when/then examples for a password change, including a rejected attempt']),
 'A6D56EBA3698': ('A room-booking request leaves open what happens when a slot is taken, a payment times out or a user goes back a step. Learners list the open questions, agree answers in a stakeholder role-play and record the rules before any code is written.',
   ['Find unclear or contradictory steps in a multi-stage booking request and record the agreed answers', 'State booking rules together with their limits so each rule can be checked by a test']),
 'CC34569CE6A5': ('A product owner wants more features than the deadline, performance target and privacy rules allow. Learners weigh the competing demands and propose a smaller release whose scope stays linked to agreed criteria.',
   ['Balance feature requests against performance, privacy and deadline constraints that pull in different directions', 'Define a reduced release that links each item to acceptance criteria and names the risks left open']),
 # MS-CORE04 Release
 '25E84C5FDDBA': ('Learners read a supplied deployment checklist for a small web service. They explain what the build artifact, the environment settings and the health endpoint each contribute, and find where the checklist still allows a return to the previous version.',
   ['Explain the part played by a build artifact, environment settings and a health endpoint during deployment', 'Point to the step in a written procedure after which the previous version can still be restored']),
 '67572E5548A5': ('Learners prepare the rollout of a booking service to staging and production, keeping environment differences in settings rather than code. They decide which health signals to watch and when to revert.',
   ['Prepare a repeatable rollout plan in which staging and production differ only by settings', 'Choose health signals to watch after release and set the conditions that trigger a revert']),
 '386342038EA4': ('A new version needs a database schema change while the old version keeps serving traffic. Learners compare blue-green, canary and expand-and-contract approaches and decide what evidence shows that going back is safe.',
   ['Compare blue-green, canary and expand-and-contract rollouts when the database schema must change', 'Specify the checks proving that old and new application versions can run against the same data']),
 # MS-FS01 UI design
 '460DAAB7C11C': ('Learners sketch the screens of a simple sign-up journey and the moves between them. They review labels, button text and messages to see whether a new user always knows what to do next.',
   ['Sketch the screens and transitions a user passes through when registering', 'Explain how clear labels and helpful messages guide a user to the next action']),
 '4C1B281AD645': ('A checkout journey can be interrupted by a timeout, a closed tab or a declined card. Learners model the journey as a set of states and decide how users return to where they stopped.',
   ['Model the saved, interrupted and resumed states of a checkout that spans several screens', 'Use a flow diagram to settle navigation and recovery after errors or interruptions']),
 'FD52058090D1': ('Account settings serve both cautious first-time users and administrators who manage many accounts. Learners compare alternative interaction designs and judge how each handles undo, confirmation and consistency across screens.',
   ['Weigh alternative designs that serve novice and expert users with conflicting expectations', 'Defend choices about undo, confirmation and consistent behaviour across several related screens']),
 # MS-FS02 Accessibility
 '9AD7623CFB27': ('Learners audit a short sign-up form using only a keyboard and a screen reader. They note controls without names, a confusing tab sequence and custom widgets that cannot be operated.',
   ['Describe why native controls, programmatic names and a logical tab sequence matter to assistive technology users', 'Find the parts of a short form that cannot be used with a keyboard or a screen reader']),
 '3576E488BF31': ('Learners implement a confirmation dialog and an inline validation message. They decide where focus moves when the dialog opens and closes and how errors are announced.',
   ['Implement focus placement, trapping and return for a modal confirmation dialog', 'Test that error messages and status updates are announced and that every control has a name']),
 '215EA3B96152': ('A data workspace combines a sortable grid, drag-and-drop and live updates. Learners judge which accessibility compromises are acceptable and plan testing with keyboard, voice control and screen readers.',
   ['Judge accessibility compromises in a grid with sorting, drag-and-drop and live updates', 'Plan testing that covers keyboard, voice control and screen reader use for one complex component']),
 # MS-FS03 API design
 '1F23A4315BCA': ("Learners document a small REST API for personal notes. They describe each endpoint's method, request body, status codes and error format.",
   ['Document methods, status codes and error bodies for a simple notes resource', 'Match create, read, update and delete actions to fitting HTTP methods and responses']),
 'F0EA6C643C74': ('Learners study a book-lending endpoint where books are addressed by identifier. The case concentrates on what the API should return when a book does not exist or is already on loan.',
   ['Describe how an identifier, a status code and an error body work together in a lending endpoint', 'Choose responses for missing books, loans that already exist and successful returns']),
 '1ED251ADA864': ('Learners specify an inventory listing API that returns results page by page, rejects invalid filters and tolerates a client sending the same request twice.',
   ['Define page size, cursors and validation errors for a stock listing endpoint', 'Review request and response examples so that success and error formats stay consistent']),
 '815D6FC46FF7': ('Learners design a ticket search endpoint with combinable filters and a ticket-creation call that a slow client may submit twice.',
   ['Specify how combined filters, empty results and invalid filter values are answered', 'Make ticket creation safe against duplicate submission by using an idempotency key']),
 '8DB140806477': ('A reservation API used by several apps must change its data model. Learners compare URL versioning, header versioning and additive change, and decide how retries behave when a reservation is only half created.',
   ['Compare versioning approaches for an API whose client apps upgrade at different times', 'Define retry and failure behaviour when a reservation request completes only in part']),
 '5BFAC5D874C2': ('External partners call a billing API and cannot all migrate at once. Learners plan a deprecation timeline and resolve what a partner should assume when a charge request times out.',
   ['Plan a deprecation and migration path for partners that depend on an existing billing interface', 'Decide how duplicate charges are prevented when a partner retries after a timeout']),
 # MS-FS04 Query languages
 'FD5BC7D33325': ('Learners read SQL statements over customer and order tables and work out their results on a small sample. Some sample rows have missing values or appear twice.',
   ['Read WHERE, JOIN and GROUP BY clauses over customer and order tables', 'Work out statement output by hand when rows contain NULLs or duplicates']),
 '9FAD42B7BAA5': ('Learners write SQL that summarises stock movements by product and week for a warehouse report, deciding how missing values are counted. They compare their output with a small dataset whose answers are known.',
   ['Write grouped SQL for a weekly stock report and decide how NULL values are counted', 'Confirm a report is correct by comparing it with expected totals on a small sample']),
 '19EB174400CE': ('A sales report becomes slow as data grows unevenly across regions. Learners compare rewritten SQL, indexes and execution plans while making sure the answer stays the same.',
   ['Compare rewritten forms of a slow report using execution plans on unevenly distributed data', 'Show that a proposed speed-up returns exactly the same rows as the original statement']),
 # MS-FS05 Integration
 '935D1D6EBEFD': ('Learners follow an order from the shop service to the email notification service. They name which part sends data and which receives it, and what the customer sees if the email service is down.',
   ['Name the sender, receiver and message content when an order triggers a notification', 'Describe what a customer experiences when a downstream service is unavailable']),
 '94EF97152E2B': ('Learners connect a checkout service to a notification service, adding timeouts and deciding what happens when only part of the work succeeds. They write checks that exercise both services together.',
   ['Coordinate checkout and notification calls with timeouts and handling for partial success', 'Write contract and end-to-end checks covering the two services working together']),
 '162A3783727F': ('A fulfilment workflow spans payment, stock and shipping services that exchange messages. Learners compare retry, deduplication and compensation strategies for messages that arrive twice or in the wrong sequence.',
   ['Compare deduplication, sequencing and compensation approaches for messages between fulfilment services', 'Argue how tightly services should depend on one another given the consistency each step needs']),
 # MS-FS06 Debugging
 '991380A07B3B': ('An invoice shows the wrong total for certain inputs. Learners reproduce the bug with a fixed input, separate what they see from why it happens and state a guess they can test.',
   ['Reproduce a wrong invoice total reliably from one specific input', 'Turn an observed symptom into a possible cause that can be confirmed or ruled out']),
 '69EFF23103D5': ('A profile edit seems saved in the browser but is missing after reload. Learners follow the data through the form, the API and the database to find where it is lost, then fix it with the smallest change and a regression test.',
   ['Follow a lost update through the browser, API and database layers to locate the fault', 'Apply the smallest justified fix and add a test that would have caught the defect']),
 '6379AC5A32BF': ('Customers occasionally receive two orders after one click. Learners list competing explanations, decide which logs or experiments would tell them apart and check that a fix holds under the conditions that caused the fault.',
   ['Rank competing explanations for a fault that appears only occasionally', 'Design observations that separate the explanations and confirm the fix under realistic load']),
 # MS-FS07 Unit testing
 '3CBE1C18D90D': ('Learners write their first automated tests for a function that accepts or rejects order quantities. They practise assertions, tests that do not depend on each other, and values at the edges of the allowed range.',
   ['Write independent assertions for a quantity-checking function', 'Pick edge values such as zero, the maximum and one above it as test inputs']),
 'A805E6072730': ('Learners test a function that checks booking date ranges. The case focuses on empty dates and ranges whose end comes before the start.',
   ['Write separate tests for valid, empty and reversed date ranges', 'Explain why each test should run on its own without shared state']),
 'FE3734588299': ('Learners test a reservation service that depends on a stock repository and a clock. They replace those dependencies with fakes so tests are repeatable, and check failures through the public interface only.',
   ['Use fakes for the repository and clock so reservation tests give the same result on every run', 'Check error handling through public methods rather than internal helpers']),
 'A20690381438': ('Learners test a scheduler that sends reminders at set times. The case focuses on controlling time inside tests and on a delivery service that fails.',
   ['Control time in tests of a reminder scheduler instead of waiting for real time to pass', "Simulate a failing delivery service and check the scheduler's reaction"]),
 '9555C97CBC43': ('Learners review an existing test suite for a pricing state machine. They look for untested transitions, mocks that hide real behaviour and tests that would pass even if the code were broken.',
   ['Find untested transitions and over-mocked dependencies in an existing suite', 'Choose the few extra tests that would catch the most likely faults in state changes']),
 '7C96DA007C29': ('Learners assess tests for a component that decides which features a customer may use. The case focuses on plan changes over time and on fakes that behave differently from the real service.',
   ['Judge whether the fakes in an entitlement suite behave like the real service', 'Prioritise tests for plan upgrades, downgrades and expiry using mutation results']),
 # MS-FS08 Code review
 'B6B672688C49': ('Learners review a short patch that adds input checks. They separate real bugs from matters of taste and write comments that explain the risk and a possible fix.',
   ['Tell a genuine defect apart from a formatting or naming preference in a short patch', 'Write review comments that state the risk and suggest a concrete change']),
 '467E1AF9AF41': ('Learners review a complete feature change for updating account details, looking at edge cases, missing tests and code that will be hard to maintain. They sort comments into must-fix and optional.',
   ['Review a feature change for edge cases, missing tests and long-term maintainability', 'Separate must-fix comments from suggestions and justify each requested change']),
 'C728A8009DCD': ('A large change alters how several services check permissions. Learners identify design and security risks that span services and decide how much extra testing the change needs before approval.',
   ['Spot security and design risks that span several services when one big change lands', 'Decide on approval and the amount of extra verification in proportion to the risk']),
 # MS-FS09 Responsive layout
 '5266FC1A2CC8': ('Learners study a product grid built with flexbox and CSS grid. They explain how items resize and wrap as the window narrows and find why one card spills outside the page.',
   ['Explain how flexible units, wrapping and media queries change a product grid', 'Find the cause of horizontal overflow on a narrow screen']),
 '0B270FCE7190': ('Learners adapt an admin screen with a sidebar, long labels and a wide table so it works on phones and large monitors without hiding needed controls.',
   ['Plan breakpoints for a management screen used on phones and wide monitors', 'Keep reading sequence and usable buttons when labels are long and tables are wide']),
 'E809B874333E': ('An analytics dashboard must show dense charts and tables in languages with longer words and right-to-left text. Learners compare layout strategies and define checks for reflow and lost content.',
   ['Compare layout approaches for crowded dashboards translated into longer or right-to-left languages', 'Define checks that catch clipped content, broken reflow and controls that shift under the pointer']),
 # MS-FS10 Semantic HTML
 '1A1E535ADE00': ('Learners mark up a contact page with headings, navigation and a message form. They decide when an element should be a link and when it should be a button.',
   ['Mark up headings, navigation and a form with elements that match their purpose', 'Choose a link or a button depending on whether the element navigates or performs an action']),
 'E227DD0C9E1B': ('Learners structure a long application form with sections, fieldsets and related help text, then check the markup with validators and browser tools.',
   ['Organise a long form with sections, fieldsets, legends and linked help text', 'Check labels, groupings and built-in element behaviour with validators and browser tools']),
 '56B6C1293FA2': ('A design system offers reusable card, tab and menu components. Learners compare markup options for each and decide when native elements must be kept and when custom roles are justified.',
   ['Compare markup choices for reusable card, tab and menu components', 'Argue when native elements must be kept and how nesting components can break their meaning']),
 # MS-FS11 Asynchronous requests
 '6ED110AAFBB0': ('Learners read code that loads a list from a server with fetch. They identify the loading, success and error branches and notice that an empty list is not an error.',
   ['Identify the loading, loaded and failed states of a fetch call that loads a list', 'Explain why a 200 response with no items differs from a 404 or 500 response']),
 'C97FCC59875C': ('Learners study a weather widget that calls a remote service. The case focuses on what the panel shows when no data comes back or the network fails.',
   ['Describe what a weather panel should display while waiting, on success and on failure', 'Separate a network error from a valid response that contains no forecast']),
 '1C35929CF055': ('In a search-as-you-type box, slow responses can overwrite newer ones. Learners cancel outdated requests and design matching loading, empty and retry displays.',
   ['Cancel or ignore outdated requests so older search results never replace newer ones', 'Design matching loading, no-results and retry displays for a live search box']),
 '5DD6DD6878EC': ('Learners build country, region and city drop-downs that load their options from a server. The case focuses on abandoning a pending request when the user changes a parent selection.',
   ['Abort pending region or city requests when the parent selection changes', 'Keep dependent drop-downs consistent while new options are loading']),
 'BAD2447DD7AB': ('Several edits are sent while the connection drops in and out. Learners compare queueing, debouncing and optimistic update strategies and decide rules for which data counts as current.',
   ['Compare queueing, debouncing and optimistic updates for overlapping saves on an unstable connection', 'Set rules for which version wins and how the interface recovers after reconnecting']),
 '095282DD9FC2': ('Learners design a draft editor that keeps working offline. The case focuses on merging saves made in two tabs or after a long disconnection.',
   ['Design how an offline draft is merged with changes saved meanwhile in another tab', 'Justify when the user must be asked to resolve a conflicting save']),
 # MS-FS12 Input validation
 '9B283985D80E': ('Learners examine a sign-up request with missing, badly formatted and out-of-range values. They also see how checks in the browser can be bypassed.',
   ['Classify registration values as missing, badly formatted or outside allowed limits', 'Explain why a request crafted outside the browser must still be checked by the server']),
 '5F28225F4C98': ('Learners validate an order request with nested items and addresses where it enters the API. They return consistent error messages and test hostile and incomplete payloads.',
   ['Apply one validation scheme with consistent error messages where order requests enter the API', 'Test nested, incomplete and malicious payloads without relying on browser checks']),
 'A13EFC8777BB': ('Web, mobile and partner clients send data to the same service using different schema versions. Learners assess where validation should live and how ambiguous encodings are normalised.',
   ['Assess where validation belongs when web, mobile and partner clients use different schema versions', 'Decide how Unicode, whitespace and encoding variants are normalised before checks run']),
 # MS-FS13 Authorization
 '0BF6C9E304D5': ("Learners walk through a notes app in which a signed-in user can open someone else's note by changing the ID in the URL. They separate who the user is from what the user is allowed to do.",
   ['Explain the difference between proving identity and being permitted to read a specific note', "Find the missing owner check that lets one user open another user's note"]),
 '53338A249C50': ("Learners add permission checks to a project API shared by several companies. They write tests for allowed requests, denied requests and attempts to reach another company's data.",
   ['Add checks on user, tenant and project for each protected API operation', 'Write tests for permitted, refused and cross-tenant requests']),
 '45F1034C455E': ('Users delegate access to assistants and background jobs, and permissions can be revoked while work is still running. Learners evaluate whether every path enforces the same policy.',
   ['Evaluate whether delegated users and background jobs follow the same permission policy', 'Decide how revoked or outdated grants are handled while operations are still in progress']),
 # MS-FS14 Transactions
 'F6DB2919E556': ('Learners examine a money transfer between two accounts that fails halfway. They explain how committing or undoing the work as one unit keeps the balances correct.',
   ['Describe how commit and rollback keep two account balances in step during a transfer', 'Spot the failure point where money could disappear if the two updates were not grouped']),
 '47EB270FF841': ('Learners study a booking that must be saved together with its payment record. The case focuses on undoing both writes when one of them fails.',
   ['Explain why a booking row and its payment row must be saved or discarded together', 'Trace what is left in the database when the second write fails and nothing is undone']),
 '8DD629D58323': ('Two shoppers try to reserve the last item at the same moment. Learners decide where the transaction starts and ends and test that stock never goes below zero.',
   ['Decide transaction start and end points for reserving the last unit of stock', 'Test simultaneous reservations to show that stock can never become negative']),
 '47C78D8480BF': ('Learners implement booking for an event with limited seats. The case focuses on clashing bookings and on safely retrying a failed attempt.',
   ['Implement seat booking so that clashing attempts cannot oversell an event', 'Retry a failed booking attempt without creating a second reservation']),
 'D3B28CE0F87E': ('A resource allocation workflow slows down and occasionally fails when many requests compete. Learners compare isolation levels, explicit locks and retry policies.',
   ['Compare isolation levels, explicit locking and retries for a heavily competed allocation', 'Weigh correctness against throughput when choosing among these approaches']),
 '3CF437DB0428': ('Learners analyse a process that allocates credit from shared pools in parallel. The case focuses on anomalies such as lost updates and on acquiring locks in a fixed sequence to avoid deadlock.',
   ['Identify lost updates and write skew in parallel credit allocation', 'Choose a locking sequence that prevents deadlock between overlapping allocations']),
 # MS-FS15 Refactoring
 'AEC0B7987AFC': ('Learners read a long function that applies order rules and find repeated code and mixed concerns. They see how tests that record current behaviour make later changes safer.',
   ['Point out repeated logic and mixed concerns inside one long order-rule function', "Explain how tests that capture today's output protect the code during later edits"]),
 'CDFE062DD04E': ("Learners plan small steps to split a checkout service that mixes pricing, payment and email. Each step keeps the service's public behaviour the same and is protected by targeted tests.",
   ['Plan a sequence of small steps to separate pricing, payment and email logic', "Keep the service's public behaviour unchanged using targeted regression tests"]),
 '3EB85A87E1C3': ('A legacy pricing subsystem must be reorganised while new features are still being added. Learners compare ways to divide it and plan a gradual migration, such as a strangler approach, with compatibility checks.',
   ['Compare ways to divide a legacy pricing subsystem into clearer modules', 'Plan a step-by-step migration with compatibility checks while feature work continues']),
 # MS-FS16 CI
 '5EC010180AD5': ('Learners read the configuration of a pipeline that runs on every pull request. They explain what starts it, which jobs run and why a red check stops the merge.',
   ['Explain what event starts a pipeline and which build and test jobs it runs', 'Describe how a failed check prevents a risky change from being merged']),
 '9FDABE9A3731': ('Learners create a pipeline for a web application that installs pinned dependencies, builds, runs tests and keeps logs and reports when something fails.',
   ['Create a pipeline that installs pinned dependencies, builds the app and runs its tests the same way each time', 'Keep logs, test reports and screenshots as downloadable artifacts when a job fails']),
 'B7884284AF1C': ("A large repository's pipeline is slow and runs code from external contributors. Learners judge caching, parallel jobs and isolation and decide how to keep checks trustworthy on limited build machines.",
   ['Judge caching, parallel jobs and isolation in a slow shared pipeline', 'Decide how to keep checks reliable when untrusted contributions run on limited build machines']),
}

def words(t):
    return re.findall(r"[a-z0-9]+", t.lower())

def ngrams(t, n=4):
    w = words(t)
    return {tuple(w[i:i + n]) for i in range(len(w) - n + 1)}

def dump(name, obj):
    (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=2) + '\n')

def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()

def load(name):
    return json.loads((SRC / name).read_text())

def build():
    if (OUT / 'manifest.json').exists():
        prev = json.loads((OUT / 'manifest.json').read_text())
        if prev.get('frozen') or prev.get('reviewStatus') != 'NEEDS_EXPERT_REVIEW':
            raise RuntimeError('v0.2 is frozen or reviewed; create a new version instead of overwriting')
    OUT.mkdir(parents=True, exist_ok=True)
    for name in ['role.json', 'skills.json', 'requirements.json', 'prerequisites.json', 'legacy-requirements.json',
                 'COMPETENCY_MATRIX.md', 'PREREQUISITES.md', 'REVIEW_CHECKLIST.md']:
        shutil.copyfile(SRC / name, OUT / name)

    skills = {s['id']: s for s in load('skills.json')}
    bindings = load('teaching-bindings.json')
    bind_by_module = {b['moduleId']: b for b in bindings}
    modules = load('modules.json')
    assert set(MODULE_TEXT) == {m['id'][4:] for m in modules}, 'module text must cover exactly the v0.1 modules'

    sources = load('sources.json')
    sources.update(NEW_SOURCES)
    dump('sources.json', sources)

    new_modules, module_trace, overlap = [], [], []
    for m in modules:
        b = bind_by_module[m['id']]
        sk = skills[b['skillId']]
        desc, outs = MODULE_TEXT[m['id'][4:]]
        codes = b['outcomeCodes']
        assert len(outs) == len(codes)
        skill_texts = {o['code']: o['text'] for o in sk['knowledgeOutcomes'][b['knowledgeLevel']]}
        _, sfia, tech, _ = SKILL_TRACE[b['skillId']]
        nm = dict(m)
        nm.update(revision=2, contentVersion=CONTENT_VERSION, description=desc, learningOutcomes=outs,
                  sourceIds=sorted(set(sfia + tech)))
        new_modules.append(nm)
        shared = [' '.join(g) for o in outs for st in skill_texts.values() for g in (ngrams(o) & ngrams(st))]
        overlap.append({'moduleId': m['id'], 'shared4grams': shared})
        module_trace.append({'moduleId': m['id'], 'title': m['title'], 'skillId': b['skillId'], 'knowledgeLevel': b['knowledgeLevel'],
                             'outcomeMap': [{'moduleOutcome': o, 'coversSkillOutcome': c, 'skillOutcomeText': skill_texts[c]} for o, c in zip(outs, codes)],
                             'sourceIds': sorted(set(sfia + tech))})
    dump('modules.json', new_modules)

    for b in bindings:
        b['mappingRationale'] = ('Module outcome i addresses skill outcome code i in independent wording (v0.2). '
                                 'Mapping authored by the project team; subject to independent review.')
    dump('teaching-bindings.json', bindings)

    # Skill trace
    skill_rows = []
    for sid, (ddat, sfia, tech, why) in SKILL_TRACE.items():
        skill_rows.append({'skillId': sid, 'name': skills[sid]['name'], 'whyNeededVi': why,
                           'ddat': [{'skill': d, 'url': anchor(d), 'levels': dict(zip(DDAT_ROLE_NAMES, DDAT_LEVELS[d])), 'basis': 'TITLE_MATCH_BY_TEAM'} for d in ddat],
                           'sfia': [{'sourceId': s, 'title': NEW_SOURCES[s]['title'], 'url': NEW_SOURCES[s]['url'], 'basis': NEW_SOURCES[s]['basis'], 'levelsDefined': NEW_SOURCES[s]['levels']} for s in sfia],
                           'technical': tech})

    # Requirement trace against DDaT levels
    req_rows = []
    for r in load('requirements.json'):
        ddat = SKILL_TRACE[r['skillId']][0]
        idx = ROLE_TO_DDAT[r['roleLevel']]
        best = max(DDAT_RANK[DDAT_LEVELS[d][idx]] for d in ddat)
        best_name = [k for k, v in DDAT_RANK.items() if v == best][0]
        top = max(r['requiredKnowledgeLevels'], key=lambda l: LEVEL_NEEDS[l])
        if best == 0:
            status, note = 'TEAM_DECISION', 'DDaT không liệt kê skill tương ứng ở cấp này.'
        elif top in DDAT_RANGE[best]:
            status, note = 'CONSISTENT', f'Mức cao nhất {LEVEL_VI[top]} nằm trong khoảng của DDaT {best_name}.'
        elif LEVEL_NEEDS[top] > max(LEVEL_NEEDS[l] for l in DDAT_RANGE[best]):
            status, note = 'ABOVE_DDAT', f'Yêu cầu {LEVEL_VI[top]} cao hơn khoảng của DDaT {best_name}; cần nhóm thẩm định xác nhận.'
        else:
            status, note = 'BELOW_DDAT_SCOPE_DECISION', f'DDaT {best_name} gợi ý mức cao hơn {LEVEL_VI[top]}: nhóm cố ý thu hẹp vì skill này hẹp hơn skill DDaT được ánh xạ.'
        req_rows.append({'requirementId': r['id'], 'skillId': r['skillId'], 'roleLevel': r['roleLevel'], 'ddatRole': DDAT_ROLE_NAMES[idx],
                         'requiredKnowledgeLevels': r['requiredKnowledgeLevels'], 'ddatLevel': best_name if best else None,
                         'status': status, 'noteVi': note})
    # Skills not required at a level (FS08/FS15 at Junior)
    present = {(r['skillId'], r['roleLevel']) for r in req_rows}
    for sid in SKILL_TRACE:
        for lvl in ['Junior', 'Middle', 'Senior']:
            if (sid, lvl) not in present:
                idx = ROLE_TO_DDAT[lvl]
                best = max(DDAT_RANK[DDAT_LEVELS[d][idx]] for d in SKILL_TRACE[sid][0])
                req_rows.append({'requirementId': None, 'skillId': sid, 'roleLevel': lvl, 'ddatRole': DDAT_ROLE_NAMES[idx], 'requiredKnowledgeLevels': [],
                                 'ddatLevel': [k for k, v in DDAT_RANK.items() if v == best][0], 'status': 'NOT_REQUIRED_TEAM_DECISION',
                                 'noteVi': 'Catalog không yêu cầu ở cấp này; skill DDaT ánh xạ rộng hơn nên đây là quyết định phạm vi của nhóm.'})

    prereq_rows = []
    for e in load('prerequisites.json'):
        src, note = PREREQ_SUPPORT.get(e['id'], (None, None))
        prereq_rows.append({'edgeId': e['id'], 'dependent': f"{e['dependentSkillId']}/{e['dependentKnowledgeLevel']}",
                            'prerequisite': f"{e['prerequisiteSkillId']}/{e['prerequisiteKnowledgeLevel']}",
                            'basis': 'SOURCE_SUPPORTED' if src else 'TEAM_RATIONALE', 'sourceId': src,
                            'noteVi': note or 'Lý do logic do nhóm biên soạn: ' + e['rationale']})

    trace = {'version': CONTENT_VERSION, 'accessedOn': ACCESSED,
             'levelMapping': {'roleToDdat': dict(zip(['Junior', 'Middle', 'Senior'], DDAT_ROLE_NAMES)),
                              'compatibleHighestGroupByDdatLevel': {'Awareness': ['FOUNDATION'], 'Working': ['FOUNDATION', 'INTERMEDIATE'], 'Practitioner': ['INTERMEDIATE', 'ADVANCED'], 'Expert': ['ADVANCED']},
                              'noteVi': 'Đây là quy ước đối chiếu của nhóm, không phải tương đương chính thức giữa DDaT và catalog.'},
             'skills': skill_rows, 'requirements': req_rows, 'prerequisites': prereq_rows, 'modules': module_trace,
             'textIndependence': {'rule': 'No 4-word sequence shared between a module outcome and the outcomes of its skill-knowledge pair; description must not contain the skill researchFocus phrase.',
                                  'modulesWithShared4grams': [o for o in overlap if o['shared4grams']]}}
    dump('traceability.json', trace)
    write_markdown(trace, new_modules, skills)

    review = [{'objectType': x['objectType'], 'objectId': x['objectId'], 'decision': None, 'reviewerId': None, 'reviewedAt': None, 'comment': None}
              for x in load('review-items.json')]
    review += [{'objectType': 'traceability', 'objectId': r['skillId'], 'decision': None, 'reviewerId': None, 'reviewedAt': None, 'comment': None} for r in skill_rows]
    dump('review-items.json', review)

    log = load('change-log.json')
    log.append({'version': CONTENT_VERSION, 'date': ACCESSED, 'change': 'MODULE_TEXT_REWRITTEN',
                'rationale': 'v0.1 module outcomes repeated skill outcome sentences verbatim and descriptions embedded the skill researchFocus. '
                             'v0.2 rewrites all 72 module descriptions and outcomes in independent wording; ids, titles, levels, scopes and bindings unchanged.'})
    log.append({'version': CONTENT_VERSION, 'date': ACCESSED, 'change': 'TRACEABILITY_ADDED',
                'rationale': 'Added traceability.json and TRACEABILITY_MATRIX.md linking skills, requirements, prerequisites and modules to DDaT, SFIA 9, MDN, OWASP ASVS 5.0.0, PostgreSQL and GitHub Actions.'})
    dump('change-log.json', log)

    v01 = json.loads((SRC / 'manifest.json').read_text())
    manifest = {k: v01[k] for k in ['datasetId', 'schemaVersion', 'phase', 'frozen', 'reviewStatus', 'reviewedBy', 'reviewedAt', 'profileCount', 'expertLabelCount', 'counts', 'legacySource', 'randomSeed', 'applicationImportReady']}
    manifest.update(version=CONTENT_VERSION, createdAt=ACCESSED, derivedFrom={'version': v01['version'], 'manifestSha256': sha(SRC / 'manifest.json')},
                    moduleTextPolicy='INDEPENDENT_WORDING', generatorSha256=sha(Path(__file__)),
                    generationMethod='v0.1 structure retained; module text rewritten by the project team; traceability compiled from sources accessed 2026-12-03.',
                    limitations=['Role requirements, prerequisites and module text still require independent review by the evaluation panel.',
                                 'DDaT mappings are title-level interpretations; most DDaT skill descriptions were not read.',
                                 'Module descriptions are synthetic specifications and do not establish learning effectiveness.',
                                 'Skill version stays research-ad-0.1 so existing profiles remain valid.'])
    manifest['files'] = {p.name: sha(p) for p in sorted(OUT.iterdir()) if p.suffix in {'.json', '.md'} and p.name != 'manifest.json'}
    dump('manifest.json', manifest)
    print(json.dumps({'modules': len(new_modules), 'modulesWithShared4grams': len(trace['textIndependence']['modulesWithShared4grams']),
                      'requirementStatus': {s: sum(1 for r in req_rows if r['status'] == s) for s in sorted({r['status'] for r in req_rows})},
                      'prerequisiteBasis': {s: sum(1 for r in prereq_rows if r['basis'] == s) for s in ['SOURCE_SUPPORTED', 'TEAM_RATIONALE']}}, indent=2))

LEVEL_VI = {'FOUNDATION': 'Nền tảng', 'INTERMEDIATE': 'Trung cấp', 'ADVANCED': 'Nâng cao'}
STATUS_VI = {'CONSISTENT': 'Khớp DDaT', 'BELOW_DDAT_SCOPE_DECISION': 'Thấp hơn DDaT (thu hẹp phạm vi)', 'ABOVE_DDAT': 'Cao hơn DDaT (cần xác nhận)',
             'TEAM_DECISION': 'Quyết định của nhóm', 'NOT_REQUIRED_TEAM_DECISION': 'Không yêu cầu (quyết định của nhóm)'}

def write_markdown(t, modules, skills):
    L = ['# Ma trận truy vết catalog Application Developer v0.2', '',
         f"Ngày tra nguồn: {t['accessedOn']}. Sinh tự động bởi `tools/build_application_developer_catalog_v02.py`; sửa nguồn trong script rồi chạy lại, không sửa tay file này.",
         '', '**Trạng thái:** chưa được nhóm thẩm định duyệt. Bảng này chỉ cho biết mỗi quyết định dựa trên nguồn nào và đâu là quyết định riêng của nhóm, không phải chứng nhận chất lượng.', '',
         '## Cách đọc', '',
         '- **Nguồn vai trò:** khung năng lực DDaT của Chính phủ Anh, vai trò Software Developer. Junior ↔ Junior developer, Middle ↔ Developer, Senior ↔ Senior developer (technical).',
         '- **Nguồn skill:** SFIA 9. `PAGE_READ` là đã đọc trang skill; `INDEX_ONLY` là chỉ đọc mục lục (tên và mô tả một dòng).',
         '- **Ánh xạ DDaT** dựa trên tên skill (`TITLE_MATCH_BY_TEAM`): đa số trang mô tả skill DDaT chưa được đọc, nên đây là diễn giải của nhóm.',
         '- **Quy ước mức** (so mức cao nhất catalog yêu cầu với mức DDaT): Awareness ↔ Nền tảng; Working ↔ Nền tảng hoặc Trung cấp; Practitioner ↔ Trung cấp hoặc Nâng cao; Expert ↔ Nâng cao. Đây là quy ước đối chiếu của nhóm, không phải tương đương chính thức.', '',
         '## 1. Vì sao vai trò cần từng skill', '', '| Skill | Tên | DDaT (Junior / Developer / Senior) | SFIA 9 | Nguồn kỹ thuật | Lý do |', '|---|---|---|---|---|---|']
    for s in t['skills']:
        dd = '<br>'.join(f"[{d['skill']}]({d['url']}): {' / '.join(v or '—' for v in d['levels'].values())}" for d in s['ddat'])
        sf = '<br>'.join(f"[{x['title'].split(': ')[1]}]({x['url']}) `{x['basis']}`" for x in s['sfia'])
        L.append(f"| {s['skillId']} | {s['name']} | {dd} | {sf} | {', '.join(s['technical']) or '—'} | {s['whyNeededVi']} |")
    L += ['', '## 2. Mức yêu cầu theo cấp so với DDaT', '',
          '| Skill | Cấp | Nhóm kiến thức yêu cầu | Mức DDaT | Đánh giá | Ghi chú |', '|---|---|---|---|---|---|']
    order = {'Junior': 0, 'Middle': 1, 'Senior': 2}
    for r in sorted(t['requirements'], key=lambda r: (r['skillId'], order[r['roleLevel']])):
        L.append(f"| {r['skillId']} | {r['roleLevel']} | {', '.join(LEVEL_VI[l] for l in r['requiredKnowledgeLevels']) or '—'} | {r['ddatLevel'] or '—'} | {STATUS_VI[r['status']]} | {r['noteVi']} |")
    counts = {}
    for r in t['requirements']:
        counts[r['status']] = counts.get(r['status'], 0) + 1
    L += ['', 'Tổng hợp: ' + '; '.join(f"{STATUS_VI[k]}: {v}" for k, v in sorted(counts.items())) + '.', '',
          '## 3. Cạnh tiên quyết', '', '| Cạnh | Phụ thuộc | Tiên quyết | Cơ sở | Ghi chú |', '|---|---|---|---|---|']
    for p in t['prerequisites']:
        L.append(f"| {p['edgeId']} | {p['dependent']} | {p['prerequisite']} | {'Có nguồn ' + p['sourceId'] if p['sourceId'] else 'Lý do của nhóm'} | {p['noteVi']} |")
    L += ['', '## 4. Module phủ outcome nào', '',
          'Mỗi outcome của module diễn đạt độc lập và phủ đúng một outcome của skill. Cột cuối giữ câu gốc của skill để người rà đối chiếu; câu gốc **không** xuất hiện trong văn bản module.', '',
          '| Module | Tiêu đề | Skill / cấp | Outcome của module | Phủ outcome skill |', '|---|---|---|---|---|']
    for m in t['modules']:
        for i, o in enumerate(m['outcomeMap']):
            head = f"| {m['moduleId']} | {m['title']} | {m['skillId']} / {LEVEL_VI[m['knowledgeLevel']]} |" if i == 0 else '| | | |'
            L.append(f"{head} {o['moduleOutcome']} | `{o['coversSkillOutcome']}`: {o['skillOutcomeText']} |")
    ti = t['textIndependence']
    L += ['', '## 5. Kiểm tra độc lập văn bản', '', f"Quy tắc: {ti['rule']}", '',
          f"Số module còn chuỗi 4 từ trùng với outcome skill: {len(ti['modulesWithShared4grams'])}.", '']
    (OUT / 'TRACEABILITY_MATRIX.md').write_text('\n'.join(L) + '\n')

    cards = ['# Module specification cards v0.2', '',
             'Synthetic benchmark descriptions, not complete lessons. Review status: NEEDS_EXPERT_REVIEW. Revision 2 rewrites description and outcomes in independent wording. '
             'A blind annotation interface must randomize card order, replace module ids with per-profile codes and hide teaching bindings.', '']
    for m in modules:
        cards += [f"## {m['id']} — {m['title']}", '', f"Knowledge group: {m['knowledgeLevel']}", '', m['description'], '', 'Learning outcomes:'] + \
                 ['- ' + x for x in m['learningOutcomes']] + ['', f"Included: {m['includedScope']}.", f"Excluded: {m['excludedScope']}.", '']
    (OUT / 'MODULE_CARDS.md').write_text('\n'.join(cards))

if __name__ == '__main__':
    build()
