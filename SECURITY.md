# Security

## Reporting
Please do not open a public issue for a security problem. Use **Report a vulnerability** on the repository's Security tab
(private vulnerability reporting must be enabled in the repository settings).

## In place
Passwords are hashed with scrypt and a per-user salt. Session tokens are stored hashed and expire after 30 days.
Spins and picks in online rooms are validated by the server.
Sign-up, login, room creation and joining are rate limited per address.

## Known gaps
- Limits are per address, so someone with many addresses can get around them, and people sharing one network share them.
- Players cannot change their password or delete their account.
- There is no privacy policy yet. One is needed before inviting the public to create accounts.
