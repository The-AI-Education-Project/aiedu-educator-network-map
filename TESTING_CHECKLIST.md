# aiEDU Educator Network - Local Testing Checklist

## Pre-Test Setup
- [ ] Run `npm install && npm run dev`
- [ ] Open http://localhost:3000 in browser
- [ ] Check browser console for errors (F12)
- [ ] Have test data ready (emails, CSVs, test profiles)

---

## 1. AUTHENTICATION FLOWS

### 1.1 Sign In / Sign Out
- [ ] Click "Sign In" button
- **Expected:** Redirects to Supabase auth login page
- [ ] Enter valid test credentials
- **Expected:** Logged in, redirected to map or profile onboarding
- [ ] Log out
- **Expected:** Returns to sign-in state, session clears

### 1.2 Session Persistence
- [ ] Sign in and refresh page
- **Expected:** Session persists, stay logged in
- [ ] Close browser tab, reopen localhost:3000
- **Expected:** Session persists across tab/window
- [ ] Sign out from another tab
- **Expected:** Both tabs detect logout

### 1.3 Auth Error Handling
- [ ] Disconnect network and try to sign in
- **Expected:** Error message displayed (not silent failure)
- [ ] Reconnect network
- **Expected:** Can sign in successfully
- [ ] Network fails after successful login
- **Expected:** Session maintained, show error for profile fetch

---

## 2. PROFILE ONBOARDING & EDITING

### 2.1 First-Time Onboarding Flow
- [ ] New user signs in
- **Expected:** Redirected to profile setup with "Welcome to aiEDU Map!" banner
- [ ] All fields are empty
- **Expected:** Profile completion shows 0%
- [ ] Fill in only "Full Name"
- **Expected:** Completion bar shows ~11%
- [ ] Click "Save Changes"
- **Expected:** Profile saved, can navigate away and return

### 2.2 Profile Completion Validation
- [ ] Leave required fields empty and click Save
- **Expected:** Either error message or validation feedback
- [ ] Enter valid data in all fields
- **Expected:** Completion reaches ~89-100%
- [ ] Click Save with valid data
- **Expected:** Success message, profile saved

### 2.3 Avatar Upload
- [ ] Click avatar area to upload
- **Expected:** File picker opens with "image/*" filter
- [ ] Select a JPG image (< 5MB)
- **Expected:** Image uploads and displays immediately
- [ ] Select PNG/GIF/WebP
- **Expected:** Uploads successfully
- [ ] Try to upload a text file (.txt)
- **Expected:** Error: "Only image files are allowed"
- [ ] Try to upload 10MB image
- **Expected:** Error: "File size must be less than 5MB"
- [ ] Upload fails (network error)
- **Expected:** Error message displayed in form

### 2.4 Text Field Validation
- [ ] Enter HTML in "Full Name": `<script>alert('xss')</script>`
- **Expected:** Saves as plain text, renders escaped (not executable)
- [ ] Enter HTML in bio: `<img src=x onerror='console.log("xss")'>`
- **Expected:** Renders as plain text, no console errors
- [ ] Enter very long name (500+ characters)
- **Expected:** Either truncated or accepts full length without UI breaking
- [ ] Enter special characters: `José García-López`
- **Expected:** Saves and displays correctly

### 2.5 LinkedIn URL Validation
- [ ] Enter invalid URL: `javascript:alert('xss')`
- **Expected:** On blur, error message appears
- [ ] Clear and enter: `https://linkedin.com/in/testuser`
- **Expected:** No error, link renders and works
- [ ] Enter incomplete URL: `linkedin.com/in/testuser` (no https)
- **Expected:** Either errors or converts to https://

### 2.6 Privacy Settings
- [ ] Uncheck "Full Name" from "Public View"
- **Expected:** Checkbox unchecks, field marked private
- [ ] Save changes
- **Expected:** Changes persist
- [ ] Log in as different user
- **Expected:** Name field not visible for that user (if in different cohort)

### 2.7 Cohort Management
- [ ] Click "Request Add" for cohort
- **Expected:** Prompt appears asking for cohort name
- [ ] Enter a cohort name
- **Expected:** Request submitted, confirmation message
- [ ] Check admin panel for cohort requests
- **Expected:** Request appears in "Requests" tab

---

## 3. MAP VIEW & NAVIGATION

### 3.1 Map Loading & Display
- [ ] Open map view
- **Expected:** Leaflet map loads, centered on US, zoom level 4
- [ ] Map displays markers for profiles with coordinates
- **Expected:** Markers appear on correct locations
- [ ] Zoom in/out with mouse wheel
- **Expected:** Map zooms smoothly
- [ ] Drag map
- **Expected:** Pan works smoothly

### 3.2 Profile Markers & Popups
- [ ] Click a marker on map
- **Expected:** Popup opens with profile info
- [ ] Popup contains: Name, Title, Location, Work Type, Cohort, Buttons
- **Expected:** All fields display correctly
- [ ] Profile name in popup contains HTML: `<b>Test</b>`
- **Expected:** Displays as plain text, not bold
- [ ] Click "View Profile" button
- **Expected:** Navigates to profile view
- [ ] Click "Message" button
- **Expected:** Navigates to messages with that user pre-selected

### 3.3 Map with Invalid Coordinates
- [ ] Add a profile with latitude = 91 (outside valid range)
- **Expected:** Profile excluded from map, no error shown
- [ ] Add profile with longitude = -181
- **Expected:** Profile excluded from map
- [ ] Profiles with valid coords still appear
- **Expected:** Map renders correctly with valid profiles only

### 3.4 Empty Map States
- [ ] As new user with no profiles visible to you
- **Expected:** Map shows US center with no markers
- [ ] Friendly message or empty state displayed
- **Expected:** Message like "No profiles visible in your network"

---

## 4. FILTERING & SEARCH

### 4.1 Text Search
- [ ] Type "teacher" in search box
- **Expected:** Map updates to show only profiles with "teacher" in name/title/bio
- [ ] Clear search box
- **Expected:** All profiles reappear
- [ ] Search with special characters: `<script>`
- **Expected:** No errors, searches as literal string
- [ ] Search with very long string (1000 chars)
- **Expected:** Performs gracefully or truncates

### 4.2 Filter By Cohort
- [ ] Select a cohort from dropdown
- **Expected:** Map updates to show only that cohort's profiles
- [ ] Select multiple cohorts
- **Expected:** Shows profiles in any of selected cohorts
- [ ] Deselect all
- **Expected:** All profiles reappear

### 4.3 Filter By Region
- [ ] Select region from dropdown
- **Expected:** Map updates, shows only that region
- [ ] Select multiple regions
- **Expected:** Shows profiles from any selected region
- [ ] Combine region + cohort filters
- **Expected:** Shows intersection (cohort AND region)

### 4.4 Filter Persistence
- [ ] Apply filters and click Share View button
- **Expected:** URL updates with filter params
- [ ] Copy URL and open in new tab
- **Expected:** Same filters applied automatically
- [ ] Refresh page with filters active
- **Expected:** Filters persist

### 4.5 No Results State
- [ ] Apply filters that match no profiles
- **Expected:** Map shows no markers
- [ ] Message appears like "No results match your filters"
- **Expected:** Clear indication to user

---

## 5. MESSAGES VIEW

### 5.1 Message Loading & Display
- [ ] Navigate to Messages view
- **Expected:** Shows contact list on left, empty chat on right
- [ ] Click a contact
- **Expected:** Chat history loads (or demo greeting message)
- [ ] Scroll through messages
- **Expected:** All messages visible, timestamps correct

### 5.2 Sending Messages
- [ ] Type a message in input field
- **Expected:** Text appears in input
- [ ] Click Send button
- **Expected:** Message appears in chat with timestamp
- [ ] Message sent by different user appears on right side
- **Expected:** Messages align correctly (sent vs received)
- [ ] Type message with newlines and special chars
- **Expected:** Renders correctly, not as HTML

### 5.3 XSS in Messages
- [ ] Type message: `<img src=x onerror='alert("xss")'>`
- **Expected:** Sends as plain text, displays escaped, no alert
- [ ] Type: `<script>console.log('xss')</script>`
- **Expected:** Displays as text, console clean
- [ ] Type regular message: "Check out this <link>"
- **Expected:** Displays correctly with angle brackets escaped

### 5.4 Contact Search
- [ ] Type name in search box
- **Expected:** Filters contact list in real-time
- [ ] Search for non-existent contact
- **Expected:** "No contacts found" message
- [ ] Clear search
- **Expected:** All contacts reappear

### 5.5 Message Persistence Warning
- [ ] Send message
- [ ] Refresh page
- **Expected:** Messages are gone (expected behavior - in-memory)
- [ ] Open DevTools → Console
- **Expected:** No errors on page refresh

### 5.6 Empty States
- [ ] No contact selected
- **Expected:** Center shows "Select a contact" message with icon
- [ ] Contact has no previous messages
- **Expected:** Demo greeting message or empty chat

---

## 6. ADMIN VIEW (If Logged in as Admin)

### 6.1 Admin Access Control
- [ ] Log in as regular user
- **Expected:** Cannot see Admin Dashboard link/button
- [ ] Log in as admin user
- **Expected:** Admin Dashboard accessible in navigation

### 6.2 Users Tab
- [ ] Click "Registered Users" tab
- **Expected:** Table loads with all users
- [ ] Table shows: ID, Name, Email, Role, Actions
- **Expected:** All columns visible and sortable (if implemented)
- [ ] Click Shield icon to promote user to admin
- **Expected:** Role changes to "admin"
- [ ] Click again to demote
- **Expected:** Role changes to "user"
- [ ] Try to demote yourself
- **Expected:** Either allows or shows warning

### 6.3 Invites Tab
- [ ] Click "Invitations" tab
- **Expected:** Shows list of pending invitations
- [ ] Columns show: Name, Email, Status, Cohort, Created Date
- **Expected:** All fields populated

### 6.4 CSV Upload - Valid File
- [ ] Click "Upload CSV" tab
- **Expected:** File input appears with instructions
- [ ] Create valid CSV: first_name,last_name,email,organization,title,cohort
- [ ] Add rows with valid emails
- **Expected:** Preview shows parsed data
- [ ] Click "Process Invitations"
- **Expected:** Success message with count
- [ ] Check Invitations tab
- **Expected:** New invitations appear

### 6.5 CSV Upload - Invalid File Type
- [ ] Try to upload .txt file
- **Expected:** Error: "Only CSV files are allowed"
- [ ] Try to upload .xlsx file
- **Expected:** Error message
- [ ] Try to upload image file
- **Expected:** Error message

### 6.6 CSV Upload - File Size Validation
- [ ] Create CSV > 5MB
- **Expected:** Error: "File size must be less than 5MB"

### 6.7 CSV Upload - Invalid Data
- [ ] Create CSV with invalid email: `notanemail`
- **Expected:** Row skipped, warning in console
- [ ] Create CSV with mixed valid/invalid rows (10 total, 3 invalid)
- **Expected:** Processes only valid rows (7), message shows partial success
- [ ] Email contains XSS: `test+<script>@example.com`
- **Expected:** Either sanitized or rejected

### 6.8 CSV Upload - Missing Fields
- [ ] CSV missing "email" column
- **Expected:** All rows skipped or error shown
- [ ] CSV with extra columns
- **Expected:** Extra columns ignored, valid columns processed

### 6.9 Cohort Management
- [ ] Click "Manage Cohorts" tab
- **Expected:** Shows list of cohorts with delete buttons
- [ ] Enter new cohort name and click "Create"
- **Expected:** New cohort added to list
- [ ] Delete a cohort
- **Expected:** Confirmation dialog appears
- [ ] Confirm deletion
- **Expected:** Cohort removed

### 6.10 Cohort Requests Tab
- [ ] Click "Cohort Requests" tab
- **Expected:** Shows pending cohort requests
- [ ] Request shows: User, Email, Requested Cohort, Status, Actions
- [ ] Click "Approve"
- **Expected:** User's cohort field updated, request marked approved
- [ ] Click "Reject"
- **Expected:** Request marked rejected
- [ ] Approve a request with cohort containing HTML: `<script>cohort</script>`
- **Expected:** Sanitized or handled safely

---

## 7. DATA VALIDATION & EDGE CASES

### 7.1 Email Validation
- [ ] Submit form with email: `user@example.com`
- **Expected:** Accepted
- [ ] Email: `user+tag@example.co.uk`
- **Expected:** Accepted
- [ ] Email: `notanemail`
- **Expected:** Rejected
- [ ] Email: `user@.com`
- **Expected:** Rejected
- [ ] Email with spaces: `user @example.com`
- **Expected:** Rejected

### 7.2 Empty Fields
- [ ] Submit profile with empty required fields
- **Expected:** Validation error or feedback
- [ ] All fields optional except maybe name/email
- **Expected:** Can save with minimal data

### 7.3 Very Long Strings
- [ ] Name field with 500 characters
- **Expected:** Either truncated at reasonable length or accepts full
- [ ] Bio field with 10,000 characters
- **Expected:** Accepts gracefully, renders without breaking layout
- [ ] Organization with 200 special chars: `!!!###$$$%%%&&&'''(((())))`
- **Expected:** Saves and displays correctly

### 7.4 Unicode & Special Characters
- [ ] Name: `José María Müller 中文`
- **Expected:** Displays correctly
- [ ] Bio with emoji: `Hello 👋 Testing 🧪`
- **Expected:** Displays correctly (or gracefully degrades)
- [ ] URL with unicode: `https://example.com/über`
- **Expected:** Handled appropriately

### 7.5 Null/Undefined Handling
- [ ] User has profile but no avatar
- **Expected:** Default avatar icon shows, no 404 errors
- [ ] User has no bio
- **Expected:** Shows placeholder text, not "null" or empty space
- [ ] Profile fields are null in database
- **Expected:** UI handles gracefully (not crashes)

### 7.6 Array Fields (Cohorts, Regions)
- [ ] User in multiple cohorts: `cohort1, cohort2, cohort3`
- **Expected:** All display correctly in profile and filters
- [ ] Profile with single cohort
- **Expected:** Still works correctly
- [ ] Cohort field empty
- **Expected:** Shows "No cohort" placeholder

---

## 8. ERROR HANDLING & RECOVERY

### 8.1 Network Errors
- [ ] Disable network (DevTools → Network → Offline)
- [ ] Try to load map
- **Expected:** Error message or graceful fallback
- [ ] Try to send message
- **Expected:** Error displayed to user
- [ ] Try to upload CSV
- **Expected:** Upload error message
- [ ] Re-enable network
- **Expected:** Functionality recovers without page reload
- [ ] Or page fully loads after network returns
- **Expected:** No data corruption

### 8.2 API Failures
- [ ] DevTools → Network → Throttle to "Slow 3G"
- [ ] Load map
- **Expected:** Loading indicator or spinner appears
- [ ] Observes until loaded
- **Expected:** No timeout errors after 30 seconds
- [ ] Try to fetch profiles
- **Expected:** Either loads or shows error, not infinite loading

### 8.3 Database Errors
- [ ] Supabase is down (or simulate by blocking API requests)
- [ ] Try to save profile
- **Expected:** Error message: "Failed to save: ..."
- [ ] Try to load messages
- **Expected:** Error message, not silent failure
- [ ] Console shows error details
- **Expected:** Helpful error for debugging

### 8.4 Storage Errors (Avatar Upload)
- [ ] Avatar storage bucket doesn't exist
- [ ] Try to upload avatar
- **Expected:** Clear error message about missing bucket
- [ ] Storage quota exceeded
- [ ] Try to upload
- **Expected:** Error: "Storage full" or similar

### 8.5 Auth Errors
- [ ] Session expires while using app
- [ ] Try to perform action
- **Expected:** Redirected to login or session refresh
- [ ] Invalid JWT token
- **Expected:** Graceful logout and redirect to login
- [ ] Multiple concurrent auth actions
- **Expected:** No race conditions or data corruption

---

## 9. UI/UX & RESPONSIVE DESIGN

### 9.1 Mobile Responsiveness
- [ ] Open on mobile device or use DevTools responsive mode
- [ ] Check map view
- **Expected:** Responsive layout, readable without horizontal scroll
- [ ] Check profile view
- **Expected:** Form inputs stack vertically
- [ ] Check messages
- **Expected:** Contact list collapses or slides under
- [ ] Check admin tables
- **Expected:** Scrollable or collapsed columns

### 9.2 Button States
- [ ] Hover over button
- **Expected:** Visual feedback (color change, shadow)
- [ ] Click button
- **Expected:** Immediate visual response
- [ ] Disabled button (e.g., empty form)
- **Expected:** Appears grayed out, cursor not-allowed
- [ ] Button while loading
- **Expected:** Shows loading state (spinner or "Saving...")

### 9.3 Form Validation UX
- [ ] Type invalid email and tab away
- **Expected:** Error appears immediately
- [ ] Correct email
- **Expected:** Error disappears
- [ ] Try to submit form with errors
- **Expected:** Submit button disabled or shows validation summary

### 9.4 Loading States
- [ ] Slow network: Map loading
- **Expected:** Loading spinner or skeleton visible
- [ ] Profile saving
- **Expected:** "Saving..." text on button
- [ ] CSV processing
- **Expected:** Progress indicator or "Processing..." message

---

## 10. SECURITY CHECKS (Post-Fixes)

### 10.1 XSS Prevention
- [ ] Test from Section 7.3: HTML in name/bio/title
- **Expected:** All displayed as escaped text, no scripts execute
- [ ] Check browser console
- **Expected:** No XSS-related errors or warnings

### 10.2 URL Sanitization
- [ ] LinkedIn URL: `javascript:alert('xss')`
- **Expected:** Not clickable, or shows error
- [ ] URL: `data:text/html,<script>alert('xss')</script>`
- **Expected:** Not clickable
- [ ] Valid LinkedIn URL
- **Expected:** Clickable and opens correctly

### 10.3 File Upload Security
- [ ] Try avatar: `.exe`, `.sh`, `.bat`
- **Expected:** Error: "Only image files allowed"
- [ ] Try CSV: `.sql`, `.js`, `.html`
- **Expected:** Error: "Only CSV files allowed"
- [ ] Valid image/CSV
- **Expected:** Uploads successfully

### 10.4 API Key Exposure
- [ ] Open browser DevTools → Sources
- [ ] Search for "GEMINI_API_KEY"
- **Expected:** Not found in bundle
- [ ] Check all JS files
- **Expected:** No API keys exposed

### 10.5 Coordinate Validation
- [ ] Try to create profile with latitude: 91
- **Expected:** Either rejected or not displayed on map
- [ ] Longitude: 200
- **Expected:** Either rejected or not displayed on map
- [ ] Valid coords: 40.7128, -74.0060 (NYC)
- **Expected:** Displays on map correctly

---

## 11. PERFORMANCE & STRESS TESTING

### 11.1 Large Dataset
- [ ] Load map with 1000+ profiles
- **Expected:** Map still responsive, no UI freeze
- [ ] Filter with 500 profiles matching
- **Expected:** Updates quickly (< 1 second)
- [ ] Scroll through admin user table with 500+ users
- **Expected:** Smooth scrolling or pagination

### 11.2 Long Strings
- [ ] Bio with 50,000 characters
- **Expected:** Loads and renders without breaking
- [ ] Name with 1000 characters
- **Expected:** Profile card doesn't break layout

### 11.3 Rapid Actions
- [ ] Quickly click filters multiple times
- **Expected:** No race conditions, map eventually settles on correct state
- [ ] Rapidly type in search box
- **Expected:** Debouncing works, no lag
- [ ] Rapidly open/close message threads
- **Expected:** No crashes or data corruption

### 11.4 Memory Leaks
- [ ] Open DevTools → Memory
- [ ] Take heap snapshot
- [ ] Navigate through app for 5 minutes
- [ ] Take another snapshot
- **Expected:** Memory usage doesn't grow excessively (< 50MB increase)

---

## 12. BROWSER COMPATIBILITY

- [ ] Chrome (latest)
- **Expected:** All features work
- [ ] Firefox (latest)
- **Expected:** All features work
- [ ] Safari (latest)
- **Expected:** All features work
- [ ] Edge (latest)
- **Expected:** All features work
- [ ] Mobile Safari (iOS)
- **Expected:** Core features work
- [ ] Chrome Mobile (Android)
- **Expected:** Core features work

---

## 13. INTEGRATION FLOWS

### 13.1 Full Onboarding Flow
- [ ] New user signs up
- [ ] Completes profile
- [ ] Sets privacy settings
- [ ] Views own profile
- **Expected:** All data persists, no loss

### 13.2 Full Message Flow
- [ ] User A views User B on map
- [ ] Clicks "Message"
- [ ] Sends message
- [ ] User B receives message (or sees in admin)
- **Expected:** Message integrity maintained

### 13.3 Full Admin Flow
- [ ] Admin creates cohort
- [ ] Admin uploads CSV with cohort
- [ ] Users auto-assigned or request join
- [ ] Users see cohort on profile
- [ ] Filter by cohort shows correct users
- **Expected:** All linked correctly

### 13.4 Privacy Flow
- [ ] User A sets fields as "Cohort Only"
- [ ] User B (same cohort) views map
- **Expected:** Sees those fields
- [ ] User C (different cohort) views map
- **Expected:** Doesn't see those fields

---

## Test Results Summary

| Category | Tests Passed | Tests Failed | Notes |
|----------|--------------|--------------|-------|
| Authentication | ___ | ___ | |
| Profile | ___ | ___ | |
| Map | ___ | ___ | |
| Messages | ___ | ___ | |
| Admin | ___ | ___ | |
| Validation | ___ | ___ | |
| Error Handling | ___ | ___ | |
| Security | ___ | ___ | |
| Performance | ___ | ___ | |
| **TOTAL** | ___ | ___ | |

---

## Critical Bugs Found
(List any blocking issues that need immediate fixes)

1. [ ] _________________________________
2. [ ] _________________________________
3. [ ] _________________________________

---

## Nice-to-Have Improvements
(Non-blocking enhancements for future)

1. [ ] _________________________________
2. [ ] _________________________________

---

**Test Date:** ____________  
**Tester Name:** ____________  
**Browser/OS:** ____________  
**Sign-off:** ____________
