# Organization Registration – Test Cases

| Item | Value |
| --- | --- |
| Feature | Organization Registration |
| Test requirement | Verify that an organization can register, verify its email and enroll MFA |

| Part | Level | Content |
| --- | --- | --- |
| [1. Functional Test Cases](#1-functional-test-cases) | End-to-end through the web UI (Playwright) | `TC-WF01-F01` – `TC-WF01-F03` |
| [2. Unit Test Cases (Backend)](#2-unit-test-cases-backend) | Isolated backend functions (JUnit 5 + Mockito) | `UT-WF01-01` – `UT-WF01-11` |

## 1. Functional Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F01 | Verify that a guest can register a new organization and its System Administrator account. | 1. Open the **Register** page (`/guest/register`).<br>2. In **Business details**, fill **Business name**: `Acme Learning`.<br>3. Select **Country**: `Vietnam`.<br>4. Select **Industry**: `Financial technology`.<br>5. Leave **Workspace address** empty (it is generated automatically).<br>6. Click **Continue to account**.<br>7. In **System Administrator account**, fill **Full name**: `QA Admin`.<br>8. Fill **Login email**: `hoangsusp@gmail.com`.<br>9. Fill **Phone number**: `+84 901 234 567`.<br>10. Fill **Password**: `Str0ngPassphrase!`.<br>11. Fill **Confirm Password**: `Str0ngPassphrase!`.<br>12. Tick **I agree to the Terms of Use and Privacy Policy**.<br>13. Click **Create account**. | - The **Verify your email** page is displayed for `hoangsusp@gmail.com`.<br>- `hoangsusp@gmail.com` receives an email "Verify your Adapt-Learn-Graph registration" with a six-digit verification code. | - Application and mail server are running.<br>- Browser has no active registration session.<br>- `hoangsusp@gmail.com` is not already registered. |
| TC-WF01-F02 | Verify that the administrator can verify the login email with the code sent by email. | 1. On the **Verify your email** page, wait until the status shows the email has been sent.<br>2. Open the mailbox of `hoangsusp@gmail.com` and open the newest verification email.<br>3. Copy the six-digit verification code.<br>4. Back in the app, fill **Email verification code** with the copied code.<br>5. Click **Verify email**. | - The email is verified without error.<br>- The **Set up your authenticator** page is displayed. | - Application and mail server are running.<br>- A registration for `hoangsusp@gmail.com` exists and its email is not yet verified.<br>- The administrator is signed in to that registration and the browser is on the **Verify your email** page.<br>- The code is used within 10 minutes after it was sent. |
| TC-WF01-F03 | Verify that the administrator can enroll MFA (authenticator app) and complete the registration. | 1. On the **Set up your authenticator** page, click **Set up authenticator**.<br>2. Scan the QR code with an authenticator app, or enter the **Manual setup key**.<br>3. Fill **Authenticator code** with the current six-digit code shown in the app.<br>4. Click **Confirm authenticator**.<br>5. On **Save your recovery codes**, save the codes and click **I have saved my recovery codes**.<br>6. Click **Continue to subscription plans**. | - 10 recovery codes are displayed after confirming the authenticator.<br>- The **Registration complete** page shows the entered organization and administrator details.<br>- The subscription plans page (`/guest/plans`) is opened. | - Application is running.<br>- A registration for `hoangsusp@gmail.com` exists with Business name `Acme Learning`, auto-generated workspace address, Full name `QA Admin`, Phone number `+84 901 234 567`, Country `Vietnam`, Industry `Financial technology`; its email is verified and no authenticator is enrolled yet.<br>- The administrator is signed in to that registration and the browser is on the **Set up your authenticator** page.<br>- An authenticator app is installed on a device with a synchronized clock. |

---

## 2. Unit Test Cases (Backend)

### 2.1 Traceability

| Functional TC | Backend unit functions |
| --- | --- |
| TC-WF01-F01 – Registration | `UT-WF01-01` – `UT-WF01-06` |
| TC-WF01-F02 – Email verification | `UT-WF01-07`, `UT-WF01-08` |
| TC-WF01-F03 – MFA enrollment | `UT-WF01-09`, `UT-WF01-10`, `UT-WF01-11` |

### 2.2 Function List

| Function Code | Function Name | Test Requirement | Precondition | Class Name | Method | Total | N | A | B |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [UT-WF01-01](#ut-wf01-01--validate-and-normalize-registration-fields) | Validate and normalize registration fields | Verify that organization and administrator details are accepted and tidied up when valid, and rejected with a clear message when missing or invalid. | None | `RegistrationFields` | `RegistrationFields()` | 12 | 2 | 5 | 5 |
| [UT-WF01-02](#ut-wf01-02--validate-administrator-password) | Validate administrator password | Verify that only passwords of 12 to 128 characters are accepted. | None | `RegistrationFields` | `validatePassword()` | 8 | 2 | 1 | 5 |
| [UT-WF01-03](#ut-wf01-03--normalize-administrator-phone-number) | Normalize administrator phone number | Verify that a phone number entered in common formats is accepted and saved without spaces or symbols, and rejected when it has fewer than 7 or more than 15 digits. | None | `RegistrationFields` | `normalizePhone()` | 11 | 3 | 2 | 6 |
| [UT-WF01-04](#ut-wf01-04--generate-workspace-address) | Generate workspace address | Verify that a workspace address is created automatically from the business name when the guest leaves it empty. | Organization details have been entered. | `RegistrationFields` | `generatedSlug()` | 8 | 2 | 2 | 4 |
| [UT-WF01-05](#ut-wf01-05--accept-signup-request-and-open-registration-session) | Accept signup request and open registration session | Verify that a registration is refused when the terms are not accepted or the phone number is missing, and that a valid registration signs the guest in to continue. | Registration service is available. | `RegistrationApplicationService` | `register()` | 8 | 3 | 5 | 0 |
| [UT-WF01-06](#ut-wf01-06--create-organization-registration-and-system-administrator-account) | Create organization registration and System Administrator account | Verify that a new organization and its administrator account are created and a verification code is sent to the login email. | Registration service is available. | `RegistrationService` | `register()` | 11 | 4 | 3 | 4 |
| [UT-WF01-07](#ut-wf01-07--request-a-new-email-verification-code) | Request a new email verification code | Verify that the administrator can request a new email code, with limits on how often codes can be sent. | The administrator is signed in to a registration whose email is not yet verified. | `RegistrationService` | `resend()` | 10 | 1 | 4 | 5 |
| [UT-WF01-08](#ut-wf01-08--verify-administrator-email) | Verify administrator email | Verify that the email is verified only with the latest valid code, and that repeated wrong codes temporarily block further attempts. | The administrator is signed in to a registration whose email is not yet verified. | `RegistrationService` | `verifyEmail()` | 13 | 2 | 7 | 4 |
| [UT-WF01-09](#ut-wf01-09--generate-authenticator-setup-secret) | Generate authenticator setup secret | Verify that the administrator receives an authenticator setup key after the email has been verified. | The email is verified and no authenticator has been set up. | `RegistrationService` | `prepareEnrollment()` | 9 | 3 | 5 | 1 |
| [UT-WF01-10](#ut-wf01-10--confirm-authenticator-and-issue-recovery-codes) | Confirm authenticator and issue recovery codes | Verify that a correct authenticator code completes the setup and provides 10 recovery codes, and that wrong codes are rejected. | The administrator has started authenticator setup. | `RegistrationService` | `confirmEnrollment()` | 10 | 2 | 5 | 3 |
| [UT-WF01-11](#ut-wf01-11--match-authenticator-code-to-a-totp-step) | Match authenticator code to a TOTP step | Verify that an authenticator code is accepted only when it is current (up to 30 seconds early or late) and has not been used before. | An authenticator has been set up. | `RegistrationCryptography` | `matchingTotpStep()` | 9 | 1 | 3 | 5 |
| **Total** | | | | | | **109** | 25 | 42 | 42 |

### 2.3 Unit Test Specifications

#### UT-WF01-01 – Validate and normalize registration fields

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-01 |
| Function Name | Validate and normalize registration fields |
| Class Name | `RegistrationFields` |
| Method Signature | `RegistrationFields(String organizationName, String subdomain, String industry, String headcount, String adminName, String adminEmail, String country, String adminPhone)` |
| Test Class | `RegistrationFieldsTest` |
| Test Requirement | Verify that organization and administrator details are accepted and tidied up when valid, and rejected with a clear message when missing or invalid. |
| Created By | |
| Executed By | |
| Lines of Code | 19 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 12 | 2 | 5 | 5 | 12 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O | O |
|  | **organizationName** | "  Acme Learning  " | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | "Acme Learning" |  | O |  |  |  | O | O | O | O | O | O | O |
|  |  | "a" × 200 |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | "a" × 201 |  |  |  | O |  |  |  |  |  |  |  |  |
|  |  | "   " (blank) |  |  |  |  | O |  |  |  |  |  |  |  |
|  | **subdomain** | "  Acme-Team " | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | null |  | O | O | O | O | O | O | O |  |  | O | O |
|  |  | "admin" (reserved) |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | "ab" (2 characters) |  |  |  |  |  |  |  |  |  | O |  |  |
|  | **industry** | "Software Engineering & AI" | O |  | O | O | O | O | O | O | O | O |  | O |
|  |  | null |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "Financial technology" (not in list) |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **headcount** | "21 - 50 employees" | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | null |  | O | O | O | O | O | O | O | O | O | O | O |
|  | **adminName** | "QA Admin" | O | O | O | O | O |  | O | O | O | O | O | O |
|  |  | "a" × 121 |  |  |  |  |  | O |  |  |  |  |  |  |
|  | **adminEmail** | " Owner@Example.Test " | O | O | O | O | O | O |  |  | O | O | O | O |
|  |  | "hoangsusp@" |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | 65-character local part + `@example.test` |  |  |  |  |  |  |  | O |  |  |  |  |
|  | **country** | " vn " | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | null |  | O | O | O | O | O | O | O | O | O | O |  |
|  |  | "ZZ" |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **adminPhone** | "+84 (901) 234-567" | O |  | O | O | O | O | O | O | O | O | O | O |
|  |  | null |  | O |  |  |  |  |  |  |  |  |  |  |
| **Confirm** | **Return** | `RegistrationFields(Acme Learning, acme-team, Software Engineering & AI, 21 - 50 employees, QA Admin, owner@example.test, VN, +84901234567)` | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | `RegistrationFields(Acme Learning, null, null, null, QA Admin, owner@example.test, null, null)` |  | O |  |  |  |  |  |  |  |  |  |  |
|  |  | `RegistrationFields("a" × 200, null, Software Engineering & AI, null, QA Admin, owner@example.test, null, +84901234567)` |  |  | O |  |  |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `organizationName` |  |  |  | O | O |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `adminName` |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `adminEmail` |  |  |  |  |  |  | O | O |  |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `subdomain` |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `industry` |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `country` |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "This field is required (maximum 200 characters)." |  |  |  | O | O |  |  |  |  |  |  |  |
|  |  | "This field is required (maximum 120 characters)." |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "Enter a valid email address (maximum 254 characters)." |  |  |  |  |  |  | O | O |  |  |  |  |
|  |  | "Use 3-63 lowercase letters, digits and internal hyphens, excluding reserved names." |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | "Choose one of the available options." |  |  |  |  |  |  |  |  |  |  | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | A | B | A | B | A | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-02 – Validate administrator password

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-02 |
| Function Name | Validate administrator password |
| Class Name | `RegistrationFields` |
| Method Signature | `static void validatePassword(String password)` |
| Test Class | `RegistrationFieldsTest` |
| Test Requirement | Verify that only passwords of 12 to 128 characters are accepted. |
| Created By | |
| Executed By | |
| Lines of Code | 6 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 8 | 2 | 1 | 5 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O |
|  | **password** | "Str0ngPassphrase!" (17 characters) | O |  |  |  |  |  |  |  |
|  |  | "a" × 12 |  | O |  |  |  |  |  |  |
|  |  | "a" × 128 |  |  | O |  |  |  |  |  |
|  |  | "a" × 11 |  |  |  | O |  |  |  |  |
|  |  | "a" × 129 |  |  |  |  | O |  |  |  |
|  |  | "  passphrase  " (14 characters incl. spaces) |  |  |  |  |  | O |  |  |
|  |  | "😀" × 12 (12 code points, 24 UTF-16 units) |  |  |  |  |  |  | O |  |
|  |  | null |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | `void` | O | O | O |  |  | O | O |  |
|  | **Exception** | None | O | O | O |  |  | O | O |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `password` |  |  |  | O | O |  |  | O |
|  | **Log Message** | "Use a password with 12-128 characters." |  |  |  | O | O |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | B | N | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |

#### UT-WF01-03 – Normalize administrator phone number

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-03 |
| Function Name | Normalize administrator phone number |
| Class Name | `RegistrationFields` |
| Method Signature | `static String normalizePhone(String phone)` |
| Test Class | `RegistrationFieldsTest` |
| Test Requirement | Verify that a phone number entered in common formats is accepted and saved without spaces or symbols, and rejected when it has fewer than 7 or more than 15 digits. |
| Created By | |
| Executed By | |
| Lines of Code | 11 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 3 | 2 | 6 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | None | O | O | O | O | O | O | O | O | O | O | O |
|  | **phone** | "+84 901 234 567" | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "(090) 123-4567" |  | O |  |  |  |  |  |  |  |  |  |
|  |  | null |  |  | O |  |  |  |  |  |  |  |  |
|  |  | "1234567" (7 digits) |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "123456" (6 digits) |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "123456789012345" (15 digits) |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "1234567890123456" (16 digits) |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "++84901234567" |  |  |  |  |  |  |  | O |  |  |  |
|  |  | "090/1234567" |  |  |  |  |  |  |  |  | O |  |  |
|  |  | "0901234567" + 31 spaces (41 characters) |  |  |  |  |  |  |  |  |  | O |  |
|  |  | "0901234567" + 30 spaces (40 characters) |  |  |  |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | "+84901234567" | O |  |  |  |  |  |  |  |  |  |  |
|  |  | "0901234567" |  | O |  |  |  |  |  |  |  |  | O |
|  |  | null |  |  | O |  |  |  |  |  |  |  |  |
|  |  | "1234567" |  |  |  | O |  |  |  |  |  |  |  |
|  |  | "123456789012345" |  |  |  |  |  | O |  |  |  |  |  |
|  | **Exception** | None | O | O | O | O |  | O |  |  |  |  | O |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `adminPhone` |  |  |  |  | O |  | O | O | O | O |  |
|  | **Log Message** | "Enter a valid phone number with 7-15 digits." |  |  |  |  | O |  | O | O | O | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | B | B | B | B | A | A | B | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-04 – Generate workspace address

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-04 |
| Function Name | Generate workspace address |
| Class Name | `RegistrationFields` |
| Method Signature | `String generatedSlug(String suffix)` |
| Test Class | `RegistrationFieldsTest` |
| Test Requirement | Verify that a workspace address is created automatically from the business name when the guest leaves it empty. |
| Created By | |
| Executed By | |
| Lines of Code | 11 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 8 | 2 | 2 | 4 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Registration details entered for administrator QA Admin (owner@example.test) with the organization name below | O | O | O | O | O | O | O | O |
|  | **organizationName** | "Acme Learning" | O |  |  |  |  | O | O | O |
|  |  | "Café Été" |  | O |  |  |  |  |  |  |
|  |  | "企業" (no ASCII letters) |  |  | O |  |  |  |  |  |
|  |  | "a" × 200 |  |  |  | O |  |  |  |  |
|  |  | "a" × 55 + " beta" (cut at 56 ends with a hyphen) |  |  |  |  | O |  |  |  |
|  | **suffix** | "k7p4m2" | O | O | O | O | O |  |  |  |
|  |  | "K7P4M2" (uppercase) |  |  |  |  |  | O |  |  |
|  |  | null |  |  |  |  |  |  | O |  |
|  |  | "k7p4m" (5 characters) |  |  |  |  |  |  |  | O |
| **Confirm** | **Return** | "acme-learning-k7p4m2" | O |  |  |  |  |  |  |  |
|  |  | "cafe-ete-k7p4m2" |  | O |  |  |  |  |  |  |
|  |  | "workspace-k7p4m2" |  |  | O |  |  |  |  |  |
|  |  | "a" × 56 + "-k7p4m2" (63 characters) |  |  |  | O |  |  |  |  |
|  |  | "a" × 55 + "-k7p4m2" (62 characters, trailing hyphen removed) |  |  |  |  | O |  |  |  |
|  | **Exception** | None | O | O | O | O | O |  |  |  |
|  |  | `IllegalArgumentException` |  |  |  |  |  | O | O | O |
|  | **Log Message** | "A six-character random slug suffix is required" |  |  |  |  |  | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | B | B | B | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |

#### UT-WF01-05 – Accept signup request and open registration session

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-05 |
| Function Name | Accept signup request and open registration session |
| Class Name | `RegistrationApplicationService` |
| Method Signature | `ViewResponse register(SignupRequest input, HttpServletRequest request)` |
| Test Class | `RegistrationApplicationServiceTest` |
| Test Requirement | Verify that a registration is refused when the terms are not accepted or the phone number is missing, and that a valid registration signs the guest in to continue. |
| Created By | |
| Executed By | |
| Lines of Code | 15 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 8 | 3 | 5 | 0 | 8 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Guest at address 203.0.113.10 has no open session | O |  | O | O | O | O | O | O |
|  |  | Guest at address 203.0.113.10 already has an open session |  | O |  |  |  |  |  |  |
|  |  | Registration is created; next step is email verification | O | O | O |  |  |  |  |  |
|  |  | Login email already registered |  |  |  |  |  |  |  | O |
|  | **policiesAccepted** | true | O | O | O |  |  | O | O | O |
|  |  | false |  |  |  | O |  |  |  |  |
|  |  | null |  |  |  |  | O |  |  |  |
|  | **adminPhone** | "+84 901 234 567" | O | O | O | O | O |  | O | O |
|  |  | "   " (blank) |  |  |  |  |  | O |  |  |
|  | **adminEmail** | "hoangsusp@gmail.com" | O | O | O | O | O | O |  | O |
|  |  | "hoangsusp@" |  |  |  |  |  |  | O |  |
|  | **organizationStructure** | null | O | O |  | O | O | O | O | O |
|  |  | departments [(2, "ENG", "Engineering", null)], jobPositions [(2, "ENG", "BE", "Backend Developer")] |  |  | O |  |  |  |  |  |
|  | **organizationName** | "Acme Learning" | O | O | O | O | O | O | O | O |
|  | **subdomain** | null | O | O | O | O | O | O | O | O |
|  | **industry** | null | O | O | O | O | O | O | O | O |
|  | **headcount** | null | O | O | O | O | O | O | O | O |
|  | **adminName** | "QA Admin" | O | O | O | O | O | O | O | O |
|  | **password** | "Str0ngPassphrase!" | O | O | O | O | O | O | O | O |
|  | **country** | null | O | O | O | O | O | O | O | O |
|  | **remoteAddr** | "203.0.113.10" | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `ViewResponse(null, VERIFY_EMAIL, hoangsusp@gmail.com, fields null, emailVerifiedAt null)` | O | O | O |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `policiesAccepted` |  |  |  | O | O |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `adminPhone` |  |  |  |  |  | O |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `adminEmail` |  |  |  |  |  |  | O |  |
|  |  | `RegistrationFailure` – `SIGNUP_CONFLICT` (propagated unchanged) |  |  |  |  |  |  |  | O |
|  | **Log Message** | "Agree to the Terms of Use and Privacy Policy to continue." |  |  |  | O | O |  |  |  |
|  |  | "Enter your phone number." |  |  |  |  |  | O |  |  |
|  |  | "Enter a valid email address (maximum 254 characters)." |  |  |  |  |  |  | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | A | A | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |

#### UT-WF01-06 – Create organization registration and System Administrator account

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-06 |
| Function Name | Create organization registration and System Administrator account |
| Class Name | `RegistrationService` |
| Method Signature | `RegistrationActor register(RegistrationFields fields, String password, String address, OrganizationStructure organizationStructure)` |
| Test Class | `RegistrationServiceTest` |
| Test Requirement | Verify that a new organization and its administrator account are created and a verification code is sent to the login email. |
| Created By | |
| Executed By | |
| Lines of Code | 35 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 11 | 4 | 3 | 4 | 11 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is fixed (T0) | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O | O |  | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are disabled |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Registration security keys are configured | O | O | O | O | O | O | O | O | O | O |  |
|  |  | Registration security keys are not configured |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Database is available | O | O | O | O | O | O | O | O | O |  |  |
|  |  | No sign-up attempts from this address in the last hour | O | O | O | O | O | O | O | O |  |  |  |
|  |  | 10 sign-up attempts from this address in the last 20 minutes |  |  |  |  |  |  |  |  | O |  |  |
|  |  | Password is hashed successfully ("hash-1") | O | O | O | O | O | O | O | O |  |  |  |
|  |  | Login email not yet registered | O | O | O | O |  | O | O | O |  |  |  |
|  |  | Login email already registered |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Random workspace suffix is "k7p4m2" | O |  | O | O |  |  | O | O |  |  |  |
|  |  | Workspace address is free | O | O | O | O |  |  |  |  |  |  |  |
|  |  | Workspace address "acme-learning" is already taken |  |  |  |  |  | O |  |  |  |  |  |
|  |  | All 10 generated workspace addresses are already taken |  |  |  |  |  |  | O |  |  |  |  |
|  |  | First 9 generated workspace addresses are taken; the 10th is free |  |  |  |  |  |  |  | O |  |  |  |
|  |  | No verification code sent yet; no emails sent from this address in the last hour | O | O | O |  |  |  |  | O |  |  |  |
|  |  | New registration (version 0) has unverified email and no authenticator | O | O | O | O |  |  |  | O |  |  |  |
|  | **organizationName** | "Acme Learning" | O | O | O | O | O | O | O | O | O | O | O |
|  | **subdomain** | null (generated) | O |  | O | O | O |  | O | O | O | O | O |
|  |  | "acme-learning" |  | O |  |  |  | O |  |  |  |  |  |
|  | **industry** | "Software Engineering & AI" | O | O | O | O | O | O | O | O | O | O | O |
|  | **headcount** | "21 - 50 employees" | O | O | O | O | O | O | O | O | O | O | O |
|  | **adminName** | "QA Admin" | O | O | O | O | O | O | O | O | O | O | O |
|  | **adminEmail** | "owner@example.test" | O | O | O | O | O | O | O | O | O | O | O |
|  | **country** | "VN" | O | O | O | O | O | O | O | O | O | O | O |
|  | **adminPhone** | "+84901234567" | O | O | O | O | O | O | O | O | O | O | O |
|  | **password** | "Str0ngPassphrase!" | O | O | O | O | O | O | O | O | O |  | O |
|  |  | "a" × 11 |  |  |  |  |  |  |  |  |  | O |  |
|  | **address** | "203.0.113.10" | O | O | O | O | O | O | O | O | O | O | O |
|  | **organizationStructure** | null | O | O |  | O | O | O | O | O | O | O | O |
|  |  | `[Department("ENG", "Engineering", null, [JobPosition("BE", "Backend Developer", [])])]` |  |  | O |  |  |  |  |  |  |  |  |
| **Confirm** | **Return** | `RegistrationActor(new accountId, PASSWORD_PROVEN, authVersion 0, issuedAt T0, mfaVerified false)` | O | O | O |  |  |  |  | O |  |  |  |
|  |  | `RegistrationActor(new accountId, FULL, authVersion 0, issuedAt T0, mfaVerified false)` |  |  |  | O |  |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O | O |  |  |  | O |  |  |  |
|  |  | `RegistrationFailure` – `SIGNUP_CONFLICT` |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `SLUG_UNAVAILABLE`, field `subdomain` |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `RegistrationFailure` – `SERVICE_UNAVAILABLE` |  |  |  |  |  |  | O |  |  |  | O |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 2400` |  |  |  |  |  |  |  |  | O |  |  |
|  |  | `RegistrationFailure` – `INVALID_INPUT`, field `password` |  |  |  |  |  |  |  |  |  | O |  |
|  | **Log Message** | "Registration cannot be created with these details. Sign in to resume an existing registration." |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "This workspace slug is already reserved. Choose another or leave it empty." |  |  |  |  |  | O |  |  |  |  |  |
|  |  | "Unable to reserve a slug. Try again." |  |  |  |  |  |  | O |  |  |  |  |
|  |  | "Too many attempts. Wait before trying again." |  |  |  |  |  |  |  |  | O |  |  |
|  |  | "Use a password with 12-128 characters." |  |  |  |  |  |  |  |  |  | O |  |
|  |  | "Registration security keys are not configured. Contact the service operator." |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | N | A | A | B | B | B | B | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-07 – Request a new email verification code

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-07 |
| Function Name | Request a new email verification code |
| Class Name | `RegistrationService` |
| Method Signature | `void resend(RegistrationActor actor, String address)` |
| Test Class | `RegistrationServiceTest` |
| Test Requirement | Verify that the administrator can request a new email code, with limits on how often codes can be sent. |
| Created By | |
| Executed By | |
| Lines of Code | 11 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 1 | 4 | 5 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is fixed (T0) | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O | O | O | O | O | O | O |  | O |
|  |  | Email verification is disabled |  |  |  |  |  |  |  |  | O |  |
|  |  | Security keys and email delivery are configured | O | O | O | O | O | O | O | O |  | O |
|  |  | Registration is active (version 1), awaiting email verification, no authenticator | O | O | O | O |  |  | O |  |  | O |
|  |  | Registration is active (version 1), email verified and registration completed |  |  |  |  |  |  |  | O |  |  |
|  |  | Code generation 1 sent 60 seconds ago; 1 code sent in the hour window started 5 minutes ago | O |  |  |  |  |  |  |  |  | O |
|  |  | Last code sent 59 seconds ago |  | O |  |  |  |  |  |  |  |  |
|  |  | 5 codes sent in the hour window started 30 minutes ago; last sent 2 minutes ago |  |  | O |  |  |  |  |  |  |  |
|  |  | 5 codes sent in the hour window started exactly 1 hour ago; last sent 2 minutes ago |  |  |  | O |  |  |  |  |  |  |
|  |  | No emails sent from this address in the last hour | O |  |  | O |  |  |  |  |  |  |
|  |  | 20 emails sent from this address in the last 10 minutes |  |  |  |  |  |  |  |  |  | O |
|  |  | New verification code is "731045" | O |  |  | O |  |  |  |  |  |  |
|  | **actor** | null |  |  |  |  | O |  |  |  |  |  |
|  | **accountId** | "7f3e2a10-4b6c-4d8e-9a1f-2c3d4e5f6a7b" | O | O | O | O |  | O | O | O | O | O |
|  | **scope** | `PASSWORD_PROVEN` | O | O | O | O |  | O | O | O | O | O |
|  | **authVersion** | 1 | O | O | O | O |  | O |  | O | O | O |
|  |  | 0 |  |  |  |  |  |  | O |  |  |  |
|  | **issuedAt** | T0 - 1 minute | O | O | O | O |  |  | O | O | O | O |
|  |  | T0 - 10 minutes |  |  |  |  |  | O |  |  |  |  |
|  | **mfaVerified** | false | O | O | O | O |  | O | O | O | O | O |
|  | **address** | "203.0.113.10" | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `void` | O |  |  | O |  |  |  |  |  |  |
|  | **Exception** | None | O |  |  | O |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 1` |  | O |  |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 1800` |  |  | O |  |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 3000` |  |  |  |  |  |  |  |  |  | O |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  |  |  |  | O | O | O |  |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  |  |  |  |  |  | O | O |  |
|  | **Log Message** | "Too many attempts. Wait before trying again." |  | O | O |  |  |  |  |  |  | O |
|  |  | "Sign in to resume registration." |  |  |  |  | O |  |  |  |  |  |
|  |  | "Your session expired. Sign in again." |  |  |  |  |  | O |  |  |  |  |
|  |  | "Your session was revoked. Sign in again." |  |  |  |  |  |  | O |  |  |  |
|  |  | "Complete the required verification step before continuing." |  |  |  |  |  |  |  | O | O |  |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | A | B | A | A | A | B |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-08 – Verify administrator email

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-08 |
| Function Name | Verify administrator email |
| Class Name | `RegistrationService` |
| Method Signature | `RegistrationActor verifyEmail(RegistrationActor actor, String code, String address)` |
| Test Class | `RegistrationServiceTest` |
| Test Requirement | Verify that the email is verified only with the latest valid code, and that repeated wrong codes temporarily block further attempts. |
| Created By | |
| Executed By | |
| Lines of Code | 20 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 13 | 2 | 7 | 4 | 13 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 | UTCID11 | UTCID12 | UTCID13 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is fixed (T0) | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O | O | O | O | O | O | O | O | O | O | O | O |
|  |  | Registration security keys are configured | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  |  | No failed code attempts for this account or address | O | O | O | O | O | O | O | O | O |  |  |  | O |
|  |  | 4 failed code attempts for this account in the last 5 minutes |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | Account is blocked from code attempts for the next 10 minutes |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | Registration is active (version 1), awaiting email verification, no authenticator | O | O | O | O | O | O | O | O | O | O |  |  |  |
|  |  | Once verified, registration moves to authenticator setup | O | O |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Registration is active (version 1), email verified and registration completed |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  |  | Code generation 1 is unused and expires in 5 minutes | O |  | O | O |  |  |  |  |  | O |  |  |  |
|  |  | Code generation 2 is unused and expires in 5 minutes |  | O |  |  | O |  |  |  |  |  |  |  |  |
|  |  | Code generation 1 was already used |  |  |  |  |  | O |  |  |  |  |  |  |  |
|  |  | Code generation 1 expires exactly now |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | Code generation 1 expires in 1 second |  |  |  |  |  |  |  | O |  |  |  |  |  |
|  |  | No verification code has been sent |  |  |  |  |  |  |  |  | O |  |  |  |  |
|  |  | Entered code matches the stored code | O | O |  |  |  |  |  | O |  |  |  |  |  |
|  |  | Entered code does not match the stored code |  |  | O |  | O |  |  |  |  | O |  |  |  |
|  | **actor** | null |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  | **accountId** | "7f3e2a10-4b6c-4d8e-9a1f-2c3d4e5f6a7b" | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  | **scope** | `PASSWORD_PROVEN` | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  | **authVersion** | 1 | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  | **issuedAt** | T0 - 1 minute | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  | **mfaVerified** | false | O | O | O | O | O | O | O | O | O | O | O |  | O |
|  | **code** | "482913" (correct code) | O |  |  |  |  | O | O | O | O |  | O |  | O |
|  |  | "731045" (correct code of generation 2) |  | O |  |  |  |  |  |  |  |  |  |  |  |
|  |  | "000000" (incorrect code) |  |  | O |  |  |  |  |  |  | O |  |  |  |
|  |  | "12345" (five digits) |  |  |  | O |  |  |  |  |  |  |  |  |  |
|  |  | "482913" (code of the previous generation) |  |  |  |  | O |  |  |  |  |  |  |  |  |
|  | **address** | "203.0.113.10" | O | O | O | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `RegistrationActor(accountId, EMAIL_PROVEN, authVersion 1, issuedAt T0, mfaVerified false)` | O | O |  |  |  |  |  | O |  |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  |  |  | O |  |  |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_PROOF` |  |  | O | O | O | O |  |  | O |  |  |  |  |
|  |  | `RegistrationFailure` – `EXPIRED_PROOF` |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 900` |  |  |  |  |  |  |  |  |  | O |  |  |  |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 600` |  |  |  |  |  |  |  |  |  |  | O |  |  |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  |  |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "This verification code is invalid or has already been used." |  |  | O | O | O | O |  |  | O |  |  |  |  |
|  |  | "The email code expired. Request a new code." |  |  |  |  |  |  | O |  |  |  |  |  |  |
|  |  | "Too many attempts. Wait before trying again." |  |  |  |  |  |  |  |  |  | O | O |  |  |
|  |  | "Sign in to continue." |  |  |  |  |  |  |  |  |  |  |  | O |  |
|  |  | "Complete the required verification step before continuing." |  |  |  |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | A | B | A | A | B | B | A | B | A | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-09 – Generate authenticator setup secret

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-09 |
| Function Name | Generate authenticator setup secret |
| Class Name | `RegistrationService` |
| Method Signature | `Enrollment prepareEnrollment(RegistrationActor actor, String existingEncryptedSecret)` |
| Test Class | `RegistrationServiceTest` |
| Test Requirement | Verify that the administrator receives an authenticator setup key after the email has been verified. |
| Created By | |
| Executed By | |
| Lines of Code | 12 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 9 | 3 | 5 | 1 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is fixed (T0) | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O | O |  | O | O | O | O | O |
|  |  | MFA is disabled |  |  |  | O |  |  |  |  |  |
|  |  | Registration security keys are configured | O | O | O |  | O | O | O | O | O |
|  |  | Email verified (version 1); authenticator setup pending, none set up yet | O | O |  |  |  |  |  |  | O |
|  |  | Registration completed (version 1); authenticator recovery required |  |  | O |  |  |  |  |  |  |
|  |  | Registration (version 1) still awaiting email verification |  |  |  |  | O |  |  |  |  |
|  |  | Registration completed (version 1) with an authenticator already set up; no recovery required |  |  |  |  |  | O |  | O |  |
|  |  | New authenticator secret "SECRET-1" is generated and stored encrypted as "enc-setup-1" | O |  | O |  |  |  |  |  |  |
|  |  | Saved setup secret "enc-setup-1" decrypts to "SECRET-1" |  | O |  |  |  |  |  |  |  |
|  |  | Saved setup secret cannot be decrypted |  |  |  |  |  |  |  |  | O |
|  |  | Setup key shown to the user is "JBSWY3DPEHPK3PXP" | O | O | O |  |  |  |  |  |  |
|  | **accountId** | "7f3e2a10-4b6c-4d8e-9a1f-2c3d4e5f6a7b" | O | O | O | O | O | O | O | O | O |
|  | **scope** | `EMAIL_PROVEN` | O | O |  | O | O | O | O |  | O |
|  |  | `RECOVERY` |  |  | O |  |  |  |  | O |  |
|  | **authVersion** | 1 | O | O | O | O | O | O | O | O | O |
|  | **issuedAt** | T0 - 1 minute | O | O | O | O | O | O |  | O | O |
|  |  | T0 - 10 minutes |  |  |  |  |  |  | O |  |  |
|  | **mfaVerified** | false | O | O | O | O | O | O | O | O | O |
|  | **existingEncryptedSecret** | null | O |  | O | O | O | O | O | O |  |
|  |  | "enc-setup-1" |  | O |  |  |  |  |  |  | O |
| **Confirm** | **Return** | `Enrollment(enc-setup-1, JBSWY3DPEHPK3PXP, owner@example.test)` | O | O | O |  |  |  |  |  |  |
|  | **Exception** | None | O | O | O |  |  |  |  |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  |  | O | O | O |  | O |  |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  |  |  |  |  |  | O |  |  |
|  |  | `IllegalStateException` (propagated) |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "Complete the required verification step before continuing." |  |  |  | O | O | O |  | O |  |
|  |  | "Your session expired. Sign in again." |  |  |  |  |  |  | O |  |  |
|  |  | "Registration secret could not be decrypted" |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | N | N | A | A | A | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |

#### UT-WF01-10 – Confirm authenticator and issue recovery codes

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-10 |
| Function Name | Confirm authenticator and issue recovery codes |
| Class Name | `RegistrationService` |
| Method Signature | `Completion confirmEnrollment(RegistrationActor actor, String encryptedSecret, String code, String address)` |
| Test Class | `RegistrationServiceTest` |
| Test Requirement | Verify that a correct authenticator code completes the setup and provides 10 recovery codes, and that wrong codes are rejected. |
| Created By | |
| Executed By | |
| Lines of Code | 19 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 2 | 5 | 3 | 10 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Current time is fixed (T0); current authenticator step is S | O | O | O | O | O | O | O | O | O | O |
|  |  | Email verification and MFA are enabled | O | O | O | O | O | O |  | O | O | O |
|  |  | MFA is disabled |  |  |  |  |  |  | O |  |  |  |
|  |  | Registration security keys are configured | O | O | O | O | O | O |  | O | O |  |
|  |  | No failed code attempts for this account or address | O | O | O | O | O | O |  |  | O |  |
|  |  | 4 failed code attempts for this account in the last 5 minutes |  |  |  |  |  |  |  | O |  |  |
|  |  | Email verified (version 1); authenticator setup pending, none set up yet | O | O | O | O | O |  |  | O |  |  |
|  |  | Registration completed (version 1); authenticator recovery required |  |  |  |  |  | O |  |  |  |  |
|  |  | Registration completed (version 1) with an authenticator already set up; no recovery required |  |  |  |  |  |  |  |  | O |  |
|  |  | Saved setup secret "enc-setup-1" decrypts to "SECRET-1" | O | O | O | O |  | O |  | O |  |  |
|  |  | Entered code matches the current step S | O |  |  |  |  | O |  |  |  |  |
|  |  | Entered code matches the previous step S-1 |  | O |  |  |  |  |  |  |  |  |
|  |  | Entered code matches no allowed step |  |  | O | O |  |  |  | O |  |  |
|  |  | 10 distinct 32-character recovery codes are generated; authenticator secret saved encrypted | O | O |  |  |  | O |  |  |  |  |
|  | **actor** | null |  |  |  |  |  |  |  |  |  | O |
|  | **accountId** | "7f3e2a10-4b6c-4d8e-9a1f-2c3d4e5f6a7b" | O | O | O | O | O | O | O | O | O |  |
|  | **scope** | `EMAIL_PROVEN` | O | O | O | O | O |  | O | O | O |  |
|  |  | `RECOVERY` |  |  |  |  |  | O |  |  |  |  |
|  | **authVersion** | 1 | O | O | O | O | O | O | O | O | O |  |
|  | **issuedAt** | T0 - 1 minute | O | O | O | O | O | O | O | O | O |  |
|  | **mfaVerified** | false | O | O | O | O | O | O | O | O | O |  |
|  | **encryptedSecret** | "enc-setup-1" | O | O | O | O |  | O | O | O | O | O |
|  |  | null |  |  |  |  | O |  |  |  |  |  |
|  | **code** | "482913" (current step) | O |  |  |  | O | O | O |  | O | O |
|  |  | "190388" (previous step) |  | O |  |  |  |  |  |  |  |  |
|  |  | "000000" (incorrect code) |  |  | O |  |  |  |  | O |  |  |
|  |  | "12345" (five digits) |  |  |  | O |  |  |  |  |  |  |
|  | **address** | "203.0.113.10" | O | O | O | O | O | O | O | O | O | O |
| **Confirm** | **Return** | `Completion(RegistrationActor(FULL, authVersion 1, issuedAt T0, mfaVerified true), {10 recovery codes in order})` | O | O |  |  |  | O |  |  |  |  |
|  | **Exception** | None | O | O |  |  |  | O |  |  |  |  |
|  |  | `RegistrationFailure` – `INVALID_PROOF` |  |  | O | O | O |  |  |  |  |  |
|  |  | `RegistrationFailure` – `FORBIDDEN` |  |  |  |  |  |  | O |  | O |  |
|  |  | `RegistrationFailure` – `RATE_LIMITED`, `retryAfterSeconds = 900` |  |  |  |  |  |  |  | O |  |  |
|  |  | `RegistrationFailure` – `UNAUTHENTICATED` |  |  |  |  |  |  |  |  |  | O |
|  | **Log Message** | "This verification code is invalid or has already been used." |  |  | O | O |  |  |  |  |  |  |
|  |  | "Set up your authenticator first." |  |  |  |  | O |  |  |  |  |  |
|  |  | "Complete the required verification step before continuing." |  |  |  |  |  |  | O |  | O |  |
|  |  | "Too many attempts. Wait before trying again." |  |  |  |  |  |  |  | O |  |  |
|  |  | "Sign in to continue." |  |  |  |  |  |  |  |  |  | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | A | B | A | N | A | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |  |

#### UT-WF01-11 – Match authenticator code to a TOTP step

**Function Information**

| Item | Value |
| --- | --- |
| Function Code | UT-WF01-11 |
| Function Name | Match authenticator code to a TOTP step |
| Class Name | `RegistrationCryptography` |
| Method Signature | `long matchingTotpStep(String encodedSecret, String code, Instant now, long lastUsedStep)` |
| Test Class | `RegistrationCryptographyTest` |
| Test Requirement | Verify that an authenticator code is accepted only when it is current (up to 30 seconds early or late) and has not been used before. |
| Created By | |
| Executed By | |
| Lines of Code | 16 |

**Test Summary**

| Passed | Failed | Untested | Normal | Abnormal | Boundary | Total |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 0 | 9 | 1 | 3 | 5 | 9 |

**Test Case Matrix**

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | **Precondition** | Security keys are configured; current authenticator step is S (time T0) | O | O | O | O | O | O | O | O | O |
|  | **encodedSecret** | "MTIzNDU2Nzg5MDEyMzQ1Njc4OTA=" (Base64 of "12345678901234567890") | O | O | O | O | O | O | O | O | O |
|  | **code** | "081804" (TOTP for step `S`) | O |  |  |  |  | O |  |  |  |
|  |  | "731029" (TOTP for step `S-1`) |  | O |  |  |  |  |  |  |  |
|  |  | "050471" (TOTP for step `S+1`) |  |  | O |  |  |  |  |  |  |
|  |  | "150727" (TOTP for step `S-2`) |  |  |  | O |  |  |  |  |  |
|  |  | "266759" (TOTP for step `S+2`) |  |  |  |  | O |  |  |  |  |
|  |  | "12345" (five digits) |  |  |  |  |  |  | O |  |  |
|  |  | null |  |  |  |  |  |  |  | O |  |
|  |  | "12a456" |  |  |  |  |  |  |  |  | O |
|  | **now** | `Instant.ofEpochSecond(1111111109)` (T0, step `S` = 37037036) | O | O | O | O | O | O | O | O | O |
|  | **lastUsedStep** | -1 | O | O | O | O | O |  | O | O | O |
|  |  | 37037036 (`S`, code already used) |  |  |  |  |  | O |  |  |  |
| **Confirm** | **Return** | `S` | O |  |  |  |  |  |  |  |  |
|  |  | `S-1` |  | O |  |  |  |  |  |  |  |
|  |  | `S+1` |  |  | O |  |  |  |  |  |  |
|  |  | `-1` |  |  |  | O | O | O | O | O | O |
|  | **Exception** | None | O | O | O | O | O | O | O | O | O |
| **Result** | **Type** | N: Normal, A: Abnormal, B: Boundary | N | B | B | B | B | A | B | A | A |
| | **Passed / Failed** | |  |  |  |  |  |  |  |  |  |
| | **Executed Date** | |  |  |  |  |  |  |  |  |  |
| | **Defect ID** | |  |  |  |  |  |  |  |  |  |
