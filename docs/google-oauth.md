# Google sign-in setup

AptiIQ supports Google Identity Services on the login and registration pages. The frontend uses `@react-oauth/google`; the backend verifies Google ID tokens with `google-auth-library`.

## 1. Create OAuth credentials

1. Open the [Google Cloud Console](https://console.cloud.google.com/).
2. Create or select a project.
3. Configure the OAuth consent screen:
   - User type: **External**
   - App name: `AptiIQ`
   - Support email and developer contact: your email
   - Add scopes for basic profile and email
4. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**.
5. Application type: **Web application**.
6. Authorized JavaScript origins:
   - `http://localhost:5173`
   - your production frontend origin, for example `https://aptiiq.vercel.app`
7. Authorized redirect URIs: the same origins (Google Identity Services uses popups, so no separate callback path is required).
8. Copy the **Client ID** (it looks like `1234567890-abc123.apps.googleusercontent.com`).

## 2. Configure the frontend

Add the client ID to `frontend/.env` (and to the hosting provider's environment settings):

```env
VITE_GOOGLE_CLIENT_ID=1234567890-abc123.apps.googleusercontent.com
```

When the variable is empty, the Google buttons are hidden and email/password sign-in still works.

## 3. Configure the backend

Add the same client ID to `backend/.env` (and to the API host's environment settings):

```env
GOOGLE_CLIENT_ID=1234567890-abc123.apps.googleusercontent.com
```

The API rejects Google sign-in when `GOOGLE_CLIENT_ID` is missing, so both sides must be configured.

## 4. Verify

1. Restart the frontend and backend after changing environment variables.
2. Open the login page and confirm the Google button appears.
3. Sign in with a test Google account and confirm a session is created.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Error 400: redirect_uri_mismatch` | Add the exact origin (scheme and port) to **Authorized JavaScript origins**. |
| `Error 401: invalid_client` | Confirm you copied the client **ID**, not the client secret. |
| Google button does not appear | Check `VITE_GOOGLE_CLIENT_ID` and restart the Vite dev server. |
| API returns "Google OAuth not configured" | Set `GOOGLE_CLIENT_ID` on the backend and restart it. |
| "This app isn't verified" | Publish the OAuth consent screen or add the account as a test user. |

## Security notes

- The client ID is public; the client secret is not needed by this application and must never be committed.
- The backend verifies the ID token audience against `GOOGLE_CLIENT_ID` before creating a session.
- Keep test users and production users separate while the consent screen is in testing mode.
- Google auth always carries an explicit intent (`login` or `register`):
  - **Login** never creates an account. If the Google email has no AptiIQ account, the API returns `404 GOOGLE_ACCOUNT_NOT_FOUND` and the app redirects to the create-account page with a notice.
  - **Register** requires an explicitly selected role (`student` or `teacher`) — the API rejects sign-up requests without one, and the registration page only renders the Google button after a role is chosen. There is no default role.
