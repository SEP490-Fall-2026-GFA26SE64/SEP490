# Organization Registration – Test Cases

| Item | Value |
| --- | --- |
| Feature | Organization Registration |
| Test requirement | Verify that an organization can register, verify its email and enroll MFA |

## Test Cases

| ID | Test Case Description | Test Case Procedure | Expected Results | Pre-conditions |
| --- | --- | --- | --- | --- |
| TC-WF01-F01 | Verify that a guest can register a new organization and its System Administrator account. | 1. Open the **Register** page (`/guest/register`).<br>2. In **Business details**, fill **Business name**.<br>3. Select **Country** and **Industry**.<br>4. Fill **Workspace address** (optional).<br>5. Click **Continue to account**.<br>6. In **System Administrator account**, fill **Full name**, **Login email** and **Phone number**.<br>7. Fill **Password** and **Confirm Password**.<br>8. Tick **I agree to the Terms of Use and Privacy Policy**.<br>9. Click **Create account**. | - The registration is created successfully.<br>- The system sends a verification code to the login email.<br>- The user is redirected to the **Verify your email** step. | - Application and mail server are running.<br>- Browser has no active registration session.<br>- Login email and workspace address are not already used. |
| TC-WF01-F02 | Verify that the administrator can verify the login email with the code sent by email. | 1. On the **Verify your email** page, wait until the status shows the email has been sent.<br>2. Open the mailbox of the login email and open the newest verification email.<br>3. Copy the verification code.<br>4. Back in the app, fill **Email verification code**.<br>5. Click **Verify email**. | - The email is verified successfully.<br>- The user is redirected to the **Set up your authenticator** step. | - TC-WF01-F01 passed; the browser is on the **Verify your email** page.<br>- The latest code is used before it expires. |
| TC-WF01-F03 | Verify that the administrator can enroll MFA (authenticator app) and complete the registration. | 1. On the **Set up your authenticator** page, click **Set up authenticator**.<br>2. Scan the QR code with an authenticator app, or enter the **Manual setup key**.<br>3. Fill **Authenticator code** with the code shown in the app.<br>4. Click **Confirm authenticator**.<br>5. On **Save your recovery codes**, save the codes and click **I have saved my recovery codes**.<br>6. Click **Continue to subscription plans**. | - MFA is enrolled successfully and one-time recovery codes are displayed.<br>- The registration is completed and a summary of the registered organization is displayed.<br>- The user is redirected to the subscription plans page. | - TC-WF01-F02 passed; the browser is on the **Set up your authenticator** page.<br>- An authenticator app is installed on a device with a synchronized clock. |

## Test Values

`O` marks the condition values and expected outputs used by each test ID. Passed/Failed, Executed Date and Defect ID are filled in when the tests are run.

### TC-WF01-F01 – Registration

| Function Code | TC-WF01-F01 | Function Name | Register organization and System Administrator account |
| --- | --- | --- | --- |
| Test requirement | Verify that a guest can register a new organization | Executed By | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 10 | 2 / 5 / 3 | 10 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 | UTCID09 | UTCID10 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Can connect with server | O | O | O | O | O | O | O | O | O | O |
|  |  | Login email is not registered | O | O | O | O | O |  | O | O | O | O |
|  |  | Login email is already registered |  |  |  |  |  | O |  |  |  |  |
|  | Business name | "Acme Learning" | O | O | O |  | O | O | O | O | O | O |
|  |  | "" (empty) |  |  |  | O |  |  |  |  |  |  |
|  | Country / Industry | "Vietnam" / "Financial technology" | O | O | O | O | O | O | O | O | O | O |
|  | Workspace address | "" (blank, auto-generated) | O |  | O | O | O | O | O | O | O | O |
|  |  | "acme-learning" |  | O |  |  |  |  |  |  |  |  |
|  | Full name | "QA Admin" | O | O | O | O | O | O | O | O | O | O |
|  | Login email | "hoangsusp@gmail.com" | O |  |  | O |  | O | O | O | O | O |
|  |  | "hoangsusp+tc02@gmail.com" |  | O |  |  |  |  |  |  |  |  |
|  |  | "hoangsusp+tc03@gmail.com" |  |  | O |  |  |  |  |  |  |  |
|  |  | "hoangsusp@" |  |  |  |  | O |  |  |  |  |  |
|  | Phone number | "+84 901 234 567" | O | O |  | O | O | O |  | O | O | O |
|  |  | "0901234" (7 digits) |  |  | O |  |  |  |  |  |  |  |
|  |  | "123456" (6 digits) |  |  |  |  |  |  | O |  |  |  |
|  | Password | "Str0ngPassphrase!" (17 characters) | O | O |  | O | O | O | O |  | O | O |
|  |  | 12 characters |  |  | O |  |  |  |  |  |  |  |
|  |  | 11 characters |  |  |  |  |  |  |  | O |  |  |
|  | Confirm Password | Same as Password | O | O | O | O | O | O | O | O |  | O |
|  |  | Different from Password |  |  |  |  |  |  |  |  | O |  |
|  | Terms of Use and Privacy Policy | Checked | O | O | O | O | O | O | O | O | O |  |
|  |  | Unchecked |  |  |  |  |  |  |  |  |  | O |
| **Confirm** | Return | Moves to **Verify your email** step and a verification code is sent to the login email | O | O | O |  |  |  |  |  |  |  |
|  |  | Stays on the current step and the invalid field is highlighted |  |  |  | O | O | O | O | O | O | O |
|  | Exception | None | O | O | O |  |  |  |  |  |  |  |
|  |  | INVALID_INPUT |  |  |  | O | O |  | O | O | O | O |
|  |  | SIGNUP_CONFLICT |  |  |  |  |  | O |  |  |  |  |
|  | Log message | "Business name: Please complete this field." |  |  |  | O |  |  |  |  |  |  |
|  |  | "Login email: Enter a valid email address." |  |  |  |  | O |  |  |  |  |  |
|  |  | "Registration cannot be created with these details. Sign in to resume an existing registration." |  |  |  |  |  | O |  |  |  |  |
|  |  | "Phone number: Enter a valid phone number with 7–15 digits." |  |  |  |  |  |  | O |  |  |  |
|  |  | "Use a password with 12-128 characters." |  |  |  |  |  |  |  | O |  |  |
|  |  | "Passwords do not match." |  |  |  |  |  |  |  |  | O |  |
|  |  | "I agree to the Terms of Use and Privacy Policy.: Agree to the Terms of Use and Privacy Policy to continue." |  |  |  |  |  |  |  |  |  | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | B | A | A | A | B | B | A | A |
| | Passed / Failed | |  |  |  |  |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |  |  |  |  |

### TC-WF01-F02 – Email verification

| Function Code | TC-WF01-F02 | Function Name | Verify administrator email |
| --- | --- | --- | --- |
| Test requirement | Verify that the administrator can verify the login email | Executed By | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 7 | 2 / 3 / 2 | 7 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Can connect with server | O | O | O | O | O | O | O |
|  |  | TC-WF01-F01 passed; page **Verify your email** is displayed | O | O | O | O | O | O | O |
|  |  | Latest code was requested less than 10 minutes ago | O | O | O | O | O | O |  |
|  |  | Latest code was requested more than 10 minutes ago |  |  |  |  |  |  | O |
|  |  | A new code was requested with **Send new email code** (after 60 seconds) |  | O |  |  |  | O |  |
|  | Email verification code | Latest six-digit code from the email | O | O |  |  |  |  | O |
|  |  | "" (empty) |  |  | O |  |  |  |  |
|  |  | "12345" (5 digits) |  |  |  | O |  |  |  |
|  |  | "000000" (wrong code) |  |  |  |  | O |  |  |
|  |  | Previous code (sent before the new code was requested) |  |  |  |  |  | O |  |
| **Confirm** | Return | Moves to **Set up your authenticator** step | O | O |  |  |  |  |  |
|  |  | Stays on **Verify your email** step |  |  | O | O | O | O | O |
|  | Exception | None | O | O |  |  |  |  |  |
|  |  | INVALID_INPUT |  |  | O | O |  |  |  |
|  |  | INVALID_PROOF |  |  |  |  | O | O |  |
|  |  | EXPIRED_PROOF |  |  |  |  |  |  | O |
|  | Log message | "Email verification code: Please complete this field." |  |  | O |  |  |  |  |
|  |  | "Email verification code: Check the format and length of this value." |  |  |  | O |  |  |  |
|  |  | "This verification code is invalid or has already been used." |  |  |  |  | O | O |  |
|  |  | "The email code expired. Request a new code." |  |  |  |  |  |  | O |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | N | A | B | A | A | B |
| | Passed / Failed | |  |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |  |

### TC-WF01-F03 – MFA enrollment

| Function Code | TC-WF01-F03 | Function Name | Enroll authenticator MFA |
| --- | --- | --- | --- |
| Test requirement | Verify that the administrator can enroll MFA and complete the registration | Executed By | |

| Passed | Failed | Untested | N / A / B | Total Test Cases |
| --- | --- | --- | --- | --- |
| 0 | 0 | 8 | 3 / 2 / 3 | 8 |

| Section | Item | Value | UTCID01 | UTCID02 | UTCID03 | UTCID04 | UTCID05 | UTCID06 | UTCID07 | UTCID08 |
| --- | --- | --- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Condition** | Precondition | Can connect with server | O | O | O | O | O | O | O | O |
|  |  | TC-WF01-F02 passed; **Set up authenticator** clicked and QR code / manual setup key added to the authenticator app | O | O | O | O | O | O |  |  |
|  |  | Recovery codes are displayed |  |  |  |  |  |  | O |  |
|  |  | **Registration complete** page is displayed |  |  |  |  |  |  |  | O |
|  | Authenticator code | Current six-digit code from the app | O |  |  |  |  |  |  |  |
|  |  | Code from the previous 30-second window |  | O |  |  |  |  |  |  |
|  |  | "" (empty) |  |  | O |  |  |  |  |  |
|  |  | "12345" (5 digits) |  |  |  | O |  |  |  |  |
|  |  | "000000" (wrong code) |  |  |  |  | O |  |  |  |
|  |  | Code older than 2 minutes |  |  |  |  |  | O |  |  |
|  | Action | Click **Confirm authenticator** | O | O | O | O | O | O |  |  |
|  |  | Click **I have saved my recovery codes** |  |  |  |  |  |  | O |  |
|  |  | Click **Continue to subscription plans** |  |  |  |  |  |  |  | O |
| **Confirm** | Return | MFA is enrolled and 10 one-time recovery codes are displayed | O | O |  |  |  |  |  |  |
|  |  | **Registration complete** page shows the registration summary |  |  |  |  |  |  | O |  |
|  |  | Subscription plans page (`/guest/plans`) is opened |  |  |  |  |  |  |  | O |
|  |  | Stays on **Set up your authenticator** step |  |  | O | O | O | O |  |  |
|  | Exception | None | O | O |  |  |  |  | O | O |
|  |  | INVALID_INPUT |  |  | O | O |  |  |  |  |
|  |  | INVALID_PROOF |  |  |  |  | O | O |  |  |
|  | Log message | "Authenticator code: Please complete this field." |  |  | O |  |  |  |  |  |
|  |  | "Authenticator code: Check the format and length of this value." |  |  |  | O |  |  |  |  |
|  |  | "This verification code is invalid or has already been used." |  |  |  |  | O | O |  |  |
| **Result** | Type (N: Normal, A: Abnormal, B: Boundary) | | N | B | A | B | A | B | N | N |
| | Passed / Failed | |  |  |  |  |  |  |  |  |
| | Executed Date | |  |  |  |  |  |  |  |  |
| | Defect ID | |  |  |  |  |  |  |  |  |
