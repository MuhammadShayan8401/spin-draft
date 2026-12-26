# Security

## Reporting
Please do not open a public issue for a security problem. Use **Report a vulnerability** on the repository's Security tab
(private vulnerability reporting must be enabled in the repository settings).

## In place
Passwords are hashed with scrypt and a per-user salt. Session tokens are stored hashed and expire after 30 days.
Spins and picks in online rooms are validated by the server.

## Known gaps
- Sign-up and room creation are not rate limited.
- The failed-login limit is kept per server instance and per username, so it resets on restart and can lock out another user.
- Players cannot change their password or delete their account.
- There is no privacy policy yet. One is needed before inviting the public to create accounts.
