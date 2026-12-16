# Security policy

**English** · [Türkçe](SECURITY.tr.md)

This is an AI translation; if the two texts differ, the Turkish one is the original.

yongastream connects your phone to your computer, so security reports are taken seriously. It is made by one person (YongaSoft) and is in **beta**.

## Reporting a security problem

**Please do not post it publicly** (not in Issues, not in a video or a post) until a fix is out.

Write to **contact@yongasoft.com** with the word "security" in the subject. English or Turkish is fine. What helps:

- what an attacker could do, and what they need for it (same Wi-Fi, a paired phone, access to the computer, …)
- the steps to see it, and the program version (Settings → General → About)
- your Windows version, and the phone and browser if a phone is involved

Please leave out real stream keys, passwords and other people's data.

## What happens next

- I read every report and answer as quickly as I can. I am one person, so I cannot promise a response time.
- If the problem is confirmed, the fix comes in a new release and is mentioned on its release page.
- There is no bug bounty (no payment for reports).
- Code changes from outside are not accepted; a description is enough, the fix is written here.

## Supported versions

| Version | Security fixes |
|---|---|
| Newest release on the [releases page](https://github.com/yongasoft/yongastream/releases/latest) | Yes |
| Every older version | No, please update |

Once a day the program asks GitHub whether there is a newer version and tells you. It never downloads or installs anything by itself, so please install the new version yourself. If you turned this notice off (Settings → General → About), look at the releases page from time to time.

## Testing it yourself

You may read the code and test the program on **your own** computer, phone and network. Please do not test on other people's devices, streams or accounts, or against Twitch, YouTube or any other service.

The automated checks are in this repository: `npm run guvenlik-denetim` (security audit) and `npm run saldiri-denemesi` (attack test). No independent security company has audited the program.

## More

- How it is protected, in plain words: [README.md, "Security and transparency"](README.md#security-and-transparency)
- Technical details (methods, what is stored where, threat model): [SECURITY-DETAILS.md](SECURITY-DETAILS.md)
- What data is where and every outside connection: [PRIVACY.md](PRIVACY.md)
