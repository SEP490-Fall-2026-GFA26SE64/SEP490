# Module specification cards v0.2

Synthetic benchmark descriptions, not complete lessons. Review status: NEEDS_EXPERT_REVIEW. Revision 2 rewrites description and outcomes in independent wording. A blind annotation interface must randomize card order, replace module ids with per-profile codes and hide teaching bindings.

## RQM-36A294466D67 — Tracing a shopping-basket calculator

Knowledge group: FOUNDATION

Learners step through a short program that totals a shopping basket, applying quantity limits and a member discount. They predict intermediate values by hand, then compare their predictions with what the program prints.

Learning outcomes:
- Follow if/else decisions and loops over basket lines to predict the final total
- Choose edge-case baskets, such as an empty basket or the largest permitted quantity, and state what the program should print

Included: Executable business logic.
Excluded: Framework deployment and architecture selection.

## RQM-9913EA625E9E — Implementing a subscription price engine

Knowledge group: INTERMEDIATE

Learners write a pricing function for monthly and annual subscription plans from a written rule sheet. The work splits the calculation into small helpers and reports unknown plans and invalid coupon codes as explicit errors.

Learning outcomes:
- Break a plan-pricing rule sheet into small functions that raise clear errors for invalid plans or coupons
- Exercise zero-month, expired-coupon and unknown-plan inputs while keeping every documented pricing rule intact

Included: Executable business logic.
Excluded: Framework deployment and architecture selection.

## RQM-E404CAA61743 — Evolving promotion rules safely

Knowledge group: ADVANCED

Learners compare two designs for a promotion engine whose discount rules change every season: a chain of conditionals and a table of rule objects. Recorded failure cases are used to judge which design copes better with new rule combinations.

Learning outcomes:
- Compare a conditional chain with a rule-table design as seasonal promotions are added and combined
- Argue for one design using recorded failures, runtime cost and the effort needed to add a new promotion

Included: Executable business logic.
Excluded: Framework deployment and architecture selection.

## RQM-54F0D846F365 — Recovering a local edit

Knowledge group: FOUNDATION

Learners work in a small repository where a configuration file was overwritten by mistake. They inspect the staging area and the commit log before restoring only the damaged file.

Learning outcomes:
- Describe what a commit records, what a branch points to and how unstaged edits differ from staged ones
- Restore one wrongly edited file from the last commit while keeping other uncommitted work in place

Included: Version-controlled collaboration.
Excluded: Build pipeline authoring and application debugging.

## RQM-F9F7B9FAA3B4 — Reconciling two checkout changes

Knowledge group: INTERMEDIATE

Two feature branches change the same checkout discount function in different ways. Learners merge them, settle the conflict so both features keep working, and tidy the commits before opening a pull request.

Learning outcomes:
- Settle a merge conflict in a shared checkout function so that both features still pass their checks
- Arrange commits into a readable sequence and mark which commit was tested before asking for review

Included: Version-controlled collaboration.
Excluded: Build pipeline authoring and application debugging.

## RQM-49A8B9DC554E — Coordinating a hotfix across releases

Knowledge group: ADVANCED

A security fix must reach two supported release lines while new work continues on the main branch. Learners compare release branches with trunk-based development and tags for this situation.

Learning outcomes:
- Propose a branching and tagging scheme that lets an urgent fix ship to several supported versions
- Assess the risk of missed back-ports, unclear provenance and failed reverts in each scheme

Included: Version-controlled collaboration.
Excluded: Build pipeline authoring and application debugging.

## RQM-070396F558FD — Specifying a password-change request

Knowledge group: FOUNDATION

Learners turn a short user request about changing a password into a structured specification. They list who acts, what is entered and what the system returns, then write concrete examples a tester could check.

Learning outcomes:
- List the user roles, data entered and system responses in a short feature request
- Write given/when/then examples for a password change, including a rejected attempt

Included: Verifiable software requirements.
Excluded: UI styling and implementation of the whole feature.

## RQM-A6D56EBA3698 — Clarifying a booking workflow

Knowledge group: INTERMEDIATE

A room-booking request leaves open what happens when a slot is taken, a payment times out or a user goes back a step. Learners list the open questions, agree answers in a stakeholder role-play and record the rules before any code is written.

Learning outcomes:
- Find unclear or contradictory steps in a multi-stage booking request and record the agreed answers
- State booking rules together with their limits so each rule can be checked by a test

Included: Verifiable software requirements.
Excluded: UI styling and implementation of the whole feature.

## RQM-CC34569CE6A5 — Negotiating a constrained product release

Knowledge group: ADVANCED

A product owner wants more features than the deadline, performance target and privacy rules allow. Learners weigh the competing demands and propose a smaller release whose scope stays linked to agreed criteria.

Learning outcomes:
- Balance feature requests against performance, privacy and deadline constraints that pull in different directions
- Define a reduced release that links each item to acceptance criteria and names the risks left open

Included: Verifiable software requirements.
Excluded: UI styling and implementation of the whole feature.

## RQM-25E84C5FDDBA — Reading a release checklist

Knowledge group: FOUNDATION

Learners read a supplied deployment checklist for a small web service. They explain what the build artifact, the environment settings and the health endpoint each contribute, and find where the checklist still allows a return to the previous version.

Learning outcomes:
- Explain the part played by a build artifact, environment settings and a health endpoint during deployment
- Point to the step in a written procedure after which the previous version can still be restored

Included: Controlled application release.
Excluded: Cloud platform administration and continuous-integration pipeline design.

## RQM-67572E5548A5 — Rolling out a booking service

Knowledge group: INTERMEDIATE

Learners prepare the rollout of a booking service to staging and production, keeping environment differences in settings rather than code. They decide which health signals to watch and when to revert.

Learning outcomes:
- Prepare a repeatable rollout plan in which staging and production differ only by settings
- Choose health signals to watch after release and set the conditions that trigger a revert

Included: Controlled application release.
Excluded: Cloud platform administration and continuous-integration pipeline design.

## RQM-386342038EA4 — Planning a staged release with schema changes

Knowledge group: ADVANCED

A new version needs a database schema change while the old version keeps serving traffic. Learners compare blue-green, canary and expand-and-contract approaches and decide what evidence shows that going back is safe.

Learning outcomes:
- Compare blue-green, canary and expand-and-contract rollouts when the database schema must change
- Specify the checks proving that old and new application versions can run against the same data

Included: Controlled application release.
Excluded: Cloud platform administration and continuous-integration pipeline design.

## RQM-460DAAB7C11C — Mapping a registration journey

Knowledge group: FOUNDATION

Learners sketch the screens of a simple sign-up journey and the moves between them. They review labels, button text and messages to see whether a new user always knows what to do next.

Learning outcomes:
- Sketch the screens and transitions a user passes through when registering
- Explain how clear labels and helpful messages guide a user to the next action

Included: User interaction design.
Excluded: Semantic HTML implementation and visual branding.

## RQM-4C1B281AD645 — Designing resumable checkout

Knowledge group: INTERMEDIATE

A checkout journey can be interrupted by a timeout, a closed tab or a declined card. Learners model the journey as a set of states and decide how users return to where they stopped.

Learning outcomes:
- Model the saved, interrupted and resumed states of a checkout that spans several screens
- Use a flow diagram to settle navigation and recovery after errors or interruptions

Included: User interaction design.
Excluded: Semantic HTML implementation and visual branding.

## RQM-FD52058090D1 — Reviewing complex account-management flows

Knowledge group: ADVANCED

Account settings serve both cautious first-time users and administrators who manage many accounts. Learners compare alternative interaction designs and judge how each handles undo, confirmation and consistency across screens.

Learning outcomes:
- Weigh alternative designs that serve novice and expert users with conflicting expectations
- Defend choices about undo, confirmation and consistent behaviour across several related screens

Included: User interaction design.
Excluded: Semantic HTML implementation and visual branding.

## RQM-9AD7623CFB27 — Finding barriers in a sign-up form

Knowledge group: FOUNDATION

Learners audit a short sign-up form using only a keyboard and a screen reader. They note controls without names, a confusing tab sequence and custom widgets that cannot be operated.

Learning outcomes:
- Describe why native controls, programmatic names and a logical tab sequence matter to assistive technology users
- Find the parts of a short form that cannot be used with a keyboard or a screen reader

Included: Accessible web interaction.
Excluded: Full accessibility certification and purely visual layout work.

## RQM-3576E488BF31 — Managing focus in a confirmation dialog

Knowledge group: INTERMEDIATE

Learners implement a confirmation dialog and an inline validation message. They decide where focus moves when the dialog opens and closes and how errors are announced.

Learning outcomes:
- Implement focus placement, trapping and return for a modal confirmation dialog
- Test that error messages and status updates are announced and that every control has a name

Included: Accessible web interaction.
Excluded: Full accessibility certification and purely visual layout work.

## RQM-215EA3B96152 — Reviewing an interactive data workspace

Knowledge group: ADVANCED

A data workspace combines a sortable grid, drag-and-drop and live updates. Learners judge which accessibility compromises are acceptable and plan testing with keyboard, voice control and screen readers.

Learning outcomes:
- Judge accessibility compromises in a grid with sorting, drag-and-drop and live updates
- Plan testing that covers keyboard, voice control and screen reader use for one complex component

Included: Accessible web interaction.
Excluded: Full accessibility certification and purely visual layout work.

## RQM-1F23A4315BCA — Describing a notes API

Knowledge group: FOUNDATION

Learners document a small REST API for personal notes. They describe each endpoint's method, request body, status codes and error format.

Learning outcomes:
- Document methods, status codes and error bodies for a simple notes resource
- Match create, read, update and delete actions to fitting HTTP methods and responses

Included: Application API contracts.
Excluded: Database schema design and UI implementation.

## RQM-F0EA6C643C74 — A library lending endpoint

Knowledge group: FOUNDATION

Learners study a book-lending endpoint where books are addressed by identifier. The case concentrates on what the API should return when a book does not exist or is already on loan.

Learning outcomes:
- Describe how an identifier, a status code and an error body work together in a lending endpoint
- Choose responses for missing books, loans that already exist and successful returns

Included: Application API contracts.
Excluded: Database schema design and UI implementation.

## RQM-1ED251ADA864 — Specifying a paginated inventory API

Knowledge group: INTERMEDIATE

Learners specify an inventory listing API that returns results page by page, rejects invalid filters and tolerates a client sending the same request twice.

Learning outcomes:
- Define page size, cursors and validation errors for a stock listing endpoint
- Review request and response examples so that success and error formats stay consistent

Included: Application API contracts.
Excluded: Database schema design and UI implementation.

## RQM-815D6FC46FF7 — A support-ticket search endpoint

Knowledge group: INTERMEDIATE

Learners design a ticket search endpoint with combinable filters and a ticket-creation call that a slow client may submit twice.

Learning outcomes:
- Specify how combined filters, empty results and invalid filter values are answered
- Make ticket creation safe against duplicate submission by using an idempotency key

Included: Application API contracts.
Excluded: Database schema design and UI implementation.

## RQM-8DB140806477 — Evolving a reservation API contract

Knowledge group: ADVANCED

A reservation API used by several apps must change its data model. Learners compare URL versioning, header versioning and additive change, and decide how retries behave when a reservation is only half created.

Learning outcomes:
- Compare versioning approaches for an API whose client apps upgrade at different times
- Define retry and failure behaviour when a reservation request completes only in part

Included: Application API contracts.
Excluded: Database schema design and UI implementation.

## RQM-5BFAC5D874C2 — A partner-facing billing contract

Knowledge group: ADVANCED

External partners call a billing API and cannot all migrate at once. Learners plan a deprecation timeline and resolve what a partner should assume when a charge request times out.

Learning outcomes:
- Plan a deprecation and migration path for partners that depend on an existing billing interface
- Decide how duplicate charges are prevented when a partner retries after a timeout

Included: Application API contracts.
Excluded: Database schema design and UI implementation.

## RQM-FD5BC7D33325 — Reading customer and order queries

Knowledge group: FOUNDATION

Learners read SQL statements over customer and order tables and work out their results on a small sample. Some sample rows have missing values or appear twice.

Learning outcomes:
- Read WHERE, JOIN and GROUP BY clauses over customer and order tables
- Work out statement output by hand when rows contain NULLs or duplicates

Included: Relational data queries.
Excluded: Database administration and transaction-isolation design.

## RQM-9FAD42B7BAA5 — Building a stock movement report

Knowledge group: INTERMEDIATE

Learners write SQL that summarises stock movements by product and week for a warehouse report, deciding how missing values are counted. They compare their output with a small dataset whose answers are known.

Learning outcomes:
- Write grouped SQL for a weekly stock report and decide how NULL values are counted
- Confirm a report is correct by comparing it with expected totals on a small sample

Included: Relational data queries.
Excluded: Database administration and transaction-isolation design.

## RQM-19EB174400CE — Reviewing a high-volume reporting query

Knowledge group: ADVANCED

A sales report becomes slow as data grows unevenly across regions. Learners compare rewritten SQL, indexes and execution plans while making sure the answer stays the same.

Learning outcomes:
- Compare rewritten forms of a slow report using execution plans on unevenly distributed data
- Show that a proposed speed-up returns exactly the same rows as the original statement

Included: Relational data queries.
Excluded: Database administration and transaction-isolation design.

## RQM-935D1D6EBEFD — Following an order notification

Knowledge group: FOUNDATION

Learners follow an order from the shop service to the email notification service. They name which part sends data and which receives it, and what the customer sees if the email service is down.

Learning outcomes:
- Name the sender, receiver and message content when an order triggers a notification
- Describe what a customer experiences when a downstream service is unavailable

Included: Component integration.
Excluded: Individual function implementation and API naming conventions alone.

## RQM-94EF97152E2B — Connecting checkout to a notification service

Knowledge group: INTERMEDIATE

Learners connect a checkout service to a notification service, adding timeouts and deciding what happens when only part of the work succeeds. They write checks that exercise both services together.

Learning outcomes:
- Coordinate checkout and notification calls with timeouts and handling for partial success
- Write contract and end-to-end checks covering the two services working together

Included: Component integration.
Excluded: Individual function implementation and API naming conventions alone.

## RQM-162A3783727F — Recovering a distributed fulfillment workflow

Knowledge group: ADVANCED

A fulfilment workflow spans payment, stock and shipping services that exchange messages. Learners compare retry, deduplication and compensation strategies for messages that arrive twice or in the wrong sequence.

Learning outcomes:
- Compare deduplication, sequencing and compensation approaches for messages between fulfilment services
- Argue how tightly services should depend on one another given the consistency each step needs

Included: Component integration.
Excluded: Individual function implementation and API naming conventions alone.

## RQM-991380A07B3B — Diagnosing an incorrect total

Knowledge group: FOUNDATION

An invoice shows the wrong total for certain inputs. Learners reproduce the bug with a fixed input, separate what they see from why it happens and state a guess they can test.

Learning outcomes:
- Reproduce a wrong invoice total reliably from one specific input
- Turn an observed symptom into a possible cause that can be confirmed or ruled out

Included: Systematic defect diagnosis.
Excluded: Broad monitoring infrastructure and feature redesign.

## RQM-69EFF23103D5 — Tracing a lost form update

Knowledge group: INTERMEDIATE

A profile edit seems saved in the browser but is missing after reload. Learners follow the data through the form, the API and the database to find where it is lost, then fix it with the smallest change and a regression test.

Learning outcomes:
- Follow a lost update through the browser, API and database layers to locate the fault
- Apply the smallest justified fix and add a test that would have caught the defect

Included: Systematic defect diagnosis.
Excluded: Broad monitoring infrastructure and feature redesign.

## RQM-6379AC5A32BF — Investigating an intermittent duplicate order

Knowledge group: ADVANCED

Customers occasionally receive two orders after one click. Learners list competing explanations, decide which logs or experiments would tell them apart and check that a fix holds under the conditions that caused the fault.

Learning outcomes:
- Rank competing explanations for a fault that appears only occasionally
- Design observations that separate the explanations and confirm the fix under realistic load

Included: Systematic defect diagnosis.
Excluded: Broad monitoring infrastructure and feature redesign.

## RQM-3CBE1C18D90D — Checking a quantity validator

Knowledge group: FOUNDATION

Learners write their first automated tests for a function that accepts or rejects order quantities. They practise assertions, tests that do not depend on each other, and values at the edges of the allowed range.

Learning outcomes:
- Write independent assertions for a quantity-checking function
- Pick edge values such as zero, the maximum and one above it as test inputs

Included: Automated unit verification.
Excluded: Full end-to-end browser testing and performance benchmarking.

## RQM-A805E6072730 — A date-range validator

Knowledge group: FOUNDATION

Learners test a function that checks booking date ranges. The case focuses on empty dates and ranges whose end comes before the start.

Learning outcomes:
- Write separate tests for valid, empty and reversed date ranges
- Explain why each test should run on its own without shared state

Included: Automated unit verification.
Excluded: Full end-to-end browser testing and performance benchmarking.

## RQM-FE3734588299 — Testing a stock reservation service

Knowledge group: INTERMEDIATE

Learners test a reservation service that depends on a stock repository and a clock. They replace those dependencies with fakes so tests are repeatable, and check failures through the public interface only.

Learning outcomes:
- Use fakes for the repository and clock so reservation tests give the same result on every run
- Check error handling through public methods rather than internal helpers

Included: Automated unit verification.
Excluded: Full end-to-end browser testing and performance benchmarking.

## RQM-A20690381438 — A notification scheduling unit

Knowledge group: INTERMEDIATE

Learners test a scheduler that sends reminders at set times. The case focuses on controlling time inside tests and on a delivery service that fails.

Learning outcomes:
- Control time in tests of a reminder scheduler instead of waiting for real time to pass
- Simulate a failing delivery service and check the scheduler's reaction

Included: Automated unit verification.
Excluded: Full end-to-end browser testing and performance benchmarking.

## RQM-9555C97CBC43 — Reviewing tests for a pricing state machine

Knowledge group: ADVANCED

Learners review an existing test suite for a pricing state machine. They look for untested transitions, mocks that hide real behaviour and tests that would pass even if the code were broken.

Learning outcomes:
- Find untested transitions and over-mocked dependencies in an existing suite
- Choose the few extra tests that would catch the most likely faults in state changes

Included: Automated unit verification.
Excluded: Full end-to-end browser testing and performance benchmarking.

## RQM-7C96DA007C29 — An entitlement decision suite

Knowledge group: ADVANCED

Learners assess tests for a component that decides which features a customer may use. The case focuses on plan changes over time and on fakes that behave differently from the real service.

Learning outcomes:
- Judge whether the fakes in an entitlement suite behave like the real service
- Prioritise tests for plan upgrades, downgrades and expiry using mutation results

Included: Automated unit verification.
Excluded: Full end-to-end browser testing and performance benchmarking.

## RQM-B6B672688C49 — Commenting on a small validation patch

Knowledge group: FOUNDATION

Learners review a short patch that adds input checks. They separate real bugs from matters of taste and write comments that explain the risk and a possible fix.

Learning outcomes:
- Tell a genuine defect apart from a formatting or naming preference in a short patch
- Write review comments that state the risk and suggest a concrete change

Included: Code review decisions.
Excluded: Writing a new feature and managing Git conflicts.

## RQM-467E1AF9AF41 — Reviewing an account-update feature

Knowledge group: INTERMEDIATE

Learners review a complete feature change for updating account details, looking at edge cases, missing tests and code that will be hard to maintain. They sort comments into must-fix and optional.

Learning outcomes:
- Review a feature change for edge cases, missing tests and long-term maintainability
- Separate must-fix comments from suggestions and justify each requested change

Included: Code review decisions.
Excluded: Writing a new feature and managing Git conflicts.

## RQM-C728A8009DCD — Reviewing a cross-service permission change

Knowledge group: ADVANCED

A large change alters how several services check permissions. Learners identify design and security risks that span services and decide how much extra testing the change needs before approval.

Learning outcomes:
- Spot security and design risks that span several services when one big change lands
- Decide on approval and the amount of extra verification in proportion to the risk

Included: Code review decisions.
Excluded: Writing a new feature and managing Git conflicts.

## RQM-5266FC1A2CC8 — Understanding a flexible product grid

Knowledge group: FOUNDATION

Learners study a product grid built with flexbox and CSS grid. They explain how items resize and wrap as the window narrows and find why one card spills outside the page.

Learning outcomes:
- Explain how flexible units, wrapping and media queries change a product grid
- Find the cause of horizontal overflow on a narrow screen

Included: Responsive interface layout.
Excluded: Visual brand design and keyboard accessibility verification.

## RQM-0B270FCE7190 — Adapting a management screen

Knowledge group: INTERMEDIATE

Learners adapt an admin screen with a sidebar, long labels and a wide table so it works on phones and large monitors without hiding needed controls.

Learning outcomes:
- Plan breakpoints for a management screen used on phones and wide monitors
- Keep reading sequence and usable buttons when labels are long and tables are wide

Included: Responsive interface layout.
Excluded: Visual brand design and keyboard accessibility verification.

## RQM-E809B874333E — Reviewing a localized analytics layout

Knowledge group: ADVANCED

An analytics dashboard must show dense charts and tables in languages with longer words and right-to-left text. Learners compare layout strategies and define checks for reflow and lost content.

Learning outcomes:
- Compare layout approaches for crowded dashboards translated into longer or right-to-left languages
- Define checks that catch clipped content, broken reflow and controls that shift under the pointer

Included: Responsive interface layout.
Excluded: Visual brand design and keyboard accessibility verification.

## RQM-1A1E535ADE00 — Structuring a contact page

Knowledge group: FOUNDATION

Learners mark up a contact page with headings, navigation and a message form. They decide when an element should be a link and when it should be a button.

Learning outcomes:
- Mark up headings, navigation and a form with elements that match their purpose
- Choose a link or a button depending on whether the element navigates or performs an action

Included: Semantic HTML structure.
Excluded: CSS layout and custom-widget interaction programming.

## RQM-E227DD0C9E1B — Marking up a grouped application form

Knowledge group: INTERMEDIATE

Learners structure a long application form with sections, fieldsets and related help text, then check the markup with validators and browser tools.

Learning outcomes:
- Organise a long form with sections, fieldsets, legends and linked help text
- Check labels, groupings and built-in element behaviour with validators and browser tools

Included: Semantic HTML structure.
Excluded: CSS layout and custom-widget interaction programming.

## RQM-56B6C1293FA2 — Reviewing reusable page primitives

Knowledge group: ADVANCED

A design system offers reusable card, tab and menu components. Learners compare markup options for each and decide when native elements must be kept and when custom roles are justified.

Learning outcomes:
- Compare markup choices for reusable card, tab and menu components
- Argue when native elements must be kept and how nesting components can break their meaning

Included: Semantic HTML structure.
Excluded: CSS layout and custom-widget interaction programming.

## RQM-6ED110AAFBB0 — Reading a remote-list request

Knowledge group: FOUNDATION

Learners read code that loads a list from a server with fetch. They identify the loading, success and error branches and notice that an empty list is not an error.

Learning outcomes:
- Identify the loading, loaded and failed states of a fetch call that loads a list
- Explain why a 200 response with no items differs from a 404 or 500 response

Included: Asynchronous browser requests.
Excluded: Server API design and distributed-message processing.

## RQM-C97FCC59875C — A remote weather panel

Knowledge group: FOUNDATION

Learners study a weather widget that calls a remote service. The case focuses on what the panel shows when no data comes back or the network fails.

Learning outcomes:
- Describe what a weather panel should display while waiting, on success and on failure
- Separate a network error from a valid response that contains no forecast

Included: Asynchronous browser requests.
Excluded: Server API design and distributed-message processing.

## RQM-1C35929CF055 — Preventing stale search results

Knowledge group: INTERMEDIATE

In a search-as-you-type box, slow responses can overwrite newer ones. Learners cancel outdated requests and design matching loading, empty and retry displays.

Learning outcomes:
- Cancel or ignore outdated requests so older search results never replace newer ones
- Design matching loading, no-results and retry displays for a live search box

Included: Asynchronous browser requests.
Excluded: Server API design and distributed-message processing.

## RQM-5DD6DD6878EC — A dependent address selector

Knowledge group: INTERMEDIATE

Learners build country, region and city drop-downs that load their options from a server. The case focuses on abandoning a pending request when the user changes a parent selection.

Learning outcomes:
- Abort pending region or city requests when the parent selection changes
- Keep dependent drop-downs consistent while new options are loading

Included: Asynchronous browser requests.
Excluded: Server API design and distributed-message processing.

## RQM-BAD2447DD7AB — Coordinating edits during unreliable connectivity

Knowledge group: ADVANCED

Several edits are sent while the connection drops in and out. Learners compare queueing, debouncing and optimistic update strategies and decide rules for which data counts as current.

Learning outcomes:
- Compare queueing, debouncing and optimistic updates for overlapping saves on an unstable connection
- Set rules for which version wins and how the interface recovers after reconnecting

Included: Asynchronous browser requests.
Excluded: Server API design and distributed-message processing.

## RQM-095282DD9FC2 — An offline-tolerant draft editor

Knowledge group: ADVANCED

Learners design a draft editor that keeps working offline. The case focuses on merging saves made in two tabs or after a long disconnection.

Learning outcomes:
- Design how an offline draft is merged with changes saved meanwhile in another tab
- Justify when the user must be asked to resolve a conflicting save

Included: Asynchronous browser requests.
Excluded: Server API design and distributed-message processing.

## RQM-9B283985D80E — Checking a registration payload

Knowledge group: FOUNDATION

Learners examine a sign-up request with missing, badly formatted and out-of-range values. They also see how checks in the browser can be bypassed.

Learning outcomes:
- Classify registration values as missing, badly formatted or outside allowed limits
- Explain why a request crafted outside the browser must still be checked by the server

Included: Application input validation.
Excluded: Authorization policy and cryptographic implementation.

## RQM-5F28225F4C98 — Validating a nested order request

Knowledge group: INTERMEDIATE

Learners validate an order request with nested items and addresses where it enters the API. They return consistent error messages and test hostile and incomplete payloads.

Learning outcomes:
- Apply one validation scheme with consistent error messages where order requests enter the API
- Test nested, incomplete and malicious payloads without relying on browser checks

Included: Application input validation.
Excluded: Authorization policy and cryptographic implementation.

## RQM-A13EFC8777BB — Reviewing validation across evolving clients

Knowledge group: ADVANCED

Web, mobile and partner clients send data to the same service using different schema versions. Learners assess where validation should live and how ambiguous encodings are normalised.

Learning outcomes:
- Assess where validation belongs when web, mobile and partner clients use different schema versions
- Decide how Unicode, whitespace and encoding variants are normalised before checks run

Included: Application input validation.
Excluded: Authorization policy and cryptographic implementation.

## RQM-0BF6C9E304D5 — Explaining access to a private note

Knowledge group: FOUNDATION

Learners walk through a notes app in which a signed-in user can open someone else's note by changing the ID in the URL. They separate who the user is from what the user is allowed to do.

Learning outcomes:
- Explain the difference between proving identity and being permitted to read a specific note
- Find the missing owner check that lets one user open another user's note

Included: Resource authorization.
Excluded: Identity-provider setup and general authentication implementation.

## RQM-53338A249C50 — Protecting a multi-tenant project API

Knowledge group: INTERMEDIATE

Learners add permission checks to a project API shared by several companies. They write tests for allowed requests, denied requests and attempts to reach another company's data.

Learning outcomes:
- Add checks on user, tenant and project for each protected API operation
- Write tests for permitted, refused and cross-tenant requests

Included: Resource authorization.
Excluded: Identity-provider setup and general authentication implementation.

## RQM-45F1034C455E — Reviewing delegated access during permission changes

Knowledge group: ADVANCED

Users delegate access to assistants and background jobs, and permissions can be revoked while work is still running. Learners evaluate whether every path enforces the same policy.

Learning outcomes:
- Evaluate whether delegated users and background jobs follow the same permission policy
- Decide how revoked or outdated grants are handled while operations are still in progress

Included: Resource authorization.
Excluded: Identity-provider setup and general authentication implementation.

## RQM-F6DB2919E556 — Reasoning about an account transfer

Knowledge group: FOUNDATION

Learners examine a money transfer between two accounts that fails halfway. They explain how committing or undoing the work as one unit keeps the balances correct.

Learning outcomes:
- Describe how commit and rollback keep two account balances in step during a transfer
- Spot the failure point where money could disappear if the two updates were not grouped

Included: Atomic data updates.
Excluded: Standalone SQL reporting and distributed consensus.

## RQM-47EB270FF841 — A booking and payment record

Knowledge group: FOUNDATION

Learners study a booking that must be saved together with its payment record. The case focuses on undoing both writes when one of them fails.

Learning outcomes:
- Explain why a booking row and its payment row must be saved or discarded together
- Trace what is left in the database when the second write fails and nothing is undone

Included: Atomic data updates.
Excluded: Standalone SQL reporting and distributed consensus.

## RQM-8DD629D58323 — Protecting inventory reservations

Knowledge group: INTERMEDIATE

Two shoppers try to reserve the last item at the same moment. Learners decide where the transaction starts and ends and test that stock never goes below zero.

Learning outcomes:
- Decide transaction start and end points for reserving the last unit of stock
- Test simultaneous reservations to show that stock can never become negative

Included: Atomic data updates.
Excluded: Standalone SQL reporting and distributed consensus.

## RQM-47C78D8480BF — A limited-seat booking transaction

Knowledge group: INTERMEDIATE

Learners implement booking for an event with limited seats. The case focuses on clashing bookings and on safely retrying a failed attempt.

Learning outcomes:
- Implement seat booking so that clashing attempts cannot oversell an event
- Retry a failed booking attempt without creating a second reservation

Included: Atomic data updates.
Excluded: Standalone SQL reporting and distributed consensus.

## RQM-D3B28CE0F87E — Reviewing a contended allocation workflow

Knowledge group: ADVANCED

A resource allocation workflow slows down and occasionally fails when many requests compete. Learners compare isolation levels, explicit locks and retry policies.

Learning outcomes:
- Compare isolation levels, explicit locking and retries for a heavily competed allocation
- Weigh correctness against throughput when choosing among these approaches

Included: Atomic data updates.
Excluded: Standalone SQL reporting and distributed consensus.

## RQM-3CF437DB0428 — A concurrent credit-allocation process

Knowledge group: ADVANCED

Learners analyse a process that allocates credit from shared pools in parallel. The case focuses on anomalies such as lost updates and on acquiring locks in a fixed sequence to avoid deadlock.

Learning outcomes:
- Identify lost updates and write skew in parallel credit allocation
- Choose a locking sequence that prevents deadlock between overlapping allocations

Included: Atomic data updates.
Excluded: Standalone SQL reporting and distributed consensus.

## RQM-AEC0B7987AFC — Recognizing duplication in order rules

Knowledge group: FOUNDATION

Learners read a long function that applies order rules and find repeated code and mixed concerns. They see how tests that record current behaviour make later changes safer.

Learning outcomes:
- Point out repeated logic and mixed concerns inside one long order-rule function
- Explain how tests that capture today's output protect the code during later edits

Included: Behavior-preserving restructuring.
Excluded: New business features and architecture replacement.

## RQM-CDFE062DD04E — Separating a coupled checkout service

Knowledge group: INTERMEDIATE

Learners plan small steps to split a checkout service that mixes pricing, payment and email. Each step keeps the service's public behaviour the same and is protected by targeted tests.

Learning outcomes:
- Plan a sequence of small steps to separate pricing, payment and email logic
- Keep the service's public behaviour unchanged using targeted regression tests

Included: Behavior-preserving restructuring.
Excluded: New business features and architecture replacement.

## RQM-3EB85A87E1C3 — Restructuring a legacy pricing subsystem

Knowledge group: ADVANCED

A legacy pricing subsystem must be reorganised while new features are still being added. Learners compare ways to divide it and plan a gradual migration, such as a strangler approach, with compatibility checks.

Learning outcomes:
- Compare ways to divide a legacy pricing subsystem into clearer modules
- Plan a step-by-step migration with compatibility checks while feature work continues

Included: Behavior-preserving restructuring.
Excluded: New business features and architecture replacement.

## RQM-5EC010180AD5 — Reading a pull-request check

Knowledge group: FOUNDATION

Learners read the configuration of a pipeline that runs on every pull request. They explain what starts it, which jobs run and why a red check stops the merge.

Learning outcomes:
- Explain what event starts a pipeline and which build and test jobs it runs
- Describe how a failed check prevents a risky change from being merged

Included: Continuous integration workflows.
Excluded: Production rollout and infrastructure provisioning.

## RQM-9FDABE9A3731 — Building a repeatable verification pipeline

Knowledge group: INTERMEDIATE

Learners create a pipeline for a web application that installs pinned dependencies, builds, runs tests and keeps logs and reports when something fails.

Learning outcomes:
- Create a pipeline that installs pinned dependencies, builds the app and runs its tests the same way each time
- Keep logs, test reports and screenshots as downloadable artifacts when a job fails

Included: Continuous integration workflows.
Excluded: Production rollout and infrastructure provisioning.

## RQM-B7884284AF1C — Reviewing a secure parallel build workflow

Knowledge group: ADVANCED

A large repository's pipeline is slow and runs code from external contributors. Learners judge caching, parallel jobs and isolation and decide how to keep checks trustworthy on limited build machines.

Learning outcomes:
- Judge caching, parallel jobs and isolation in a slow shared pipeline
- Decide how to keep checks reliable when untrusted contributions run on limited build machines

Included: Continuous integration workflows.
Excluded: Production rollout and infrastructure provisioning.
