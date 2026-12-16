# Privacy

[Türkçe](PRIVACY.tr.md)

This is an AI translation; if the two texts differ, the Turkish one is the original.

Last updated: 16 December 2026. Checked against the program code of that day (version 0.7.0). This page covers the official yongastream program for Windows, made by YongaSoft.

## In short

- **No data comes to YongaSoft.** There is no yongastream account, no YongaSoft server, no tracking, no usage statistics, no ads and no automatic error reports.
- Your settings, buttons, macros and sign-ins stay **on your own computer**.
- Your phone talks to your computer directly over your home network.
- The features that use the internet are the ones **you turn on**: connecting a Twitch account, Multistream, and links you open. There is one exception: at most once a day the program asks GitHub whether there is a new version; you can turn this off. Every connection is listed below.

## What is stored, and where

| What | Where | Good to know |
|---|---|---|
| Buttons, pages, macros, screens, counters, lists, settings | Your Windows user folder: `%APPDATA%\yongastream` | Copied into the daily backup in the same folder |
| Twitch sign-in (access tokens, account name and number) | Same folder, **encrypted** | Not sent to the phone (the account name is shown there), not in backups. Your password never reaches the program: you sign in on the platform's own page |
| Multistream keys | Same folder, **encrypted** | Never sent to the phone, not in backups |
| OBS password | If the program reads it from OBS (the default): **only in OBS's own settings file**; it is not copied to our folder. If you type it in yourself: same folder, **encrypted** | Never sent to the phone, not in backups; used only to connect to OBS. If you press **Connect OBS**, the program writes to OBS's WebSocket settings file: it turns WebSocket on and, if there is no password, sets a random one. An existing password is left alone |
| Paired phones and tablets | Same folder | Name, permissions and a fingerprint (hash) of the device key; not in backups |
| Photos and clips you take | Same folder | Files older than 7 days, and the oldest ones above 2 GB in total, are deleted automatically by default |
| Your edit markers and editing notes | **OBS's recording folder**, next to the video | A plain text file (and a marker file for your editing program). Written only when you place a marker; not deleted by a reset or by uninstalling |
| Error log | Same folder | 7 days by default (you can choose 1–30) and at most 20 MB. Passwords, keys, IP addresses, the computer name and the Windows user name are filtered out; window titles, chat and macro texts are not written |
| Performance summary of your last 20 streams | Same folder | Duration, load, dropped frames, hardware and version names. No channel name, title or chat |
| Chat messages and viewer names | **Memory only** | The last 100 lines; gone when the program closes |
| On the phone | The phone's browser | The device key, view settings and a copy of the app pages, so that it opens quickly |

**What goes to your phone:** what the panel shows, such as your buttons, the OBS state and preview, chat, and the song that is playing. It goes only to devices you approved, over your home network. If you open the app from the home screen shortcut, this connection is encrypted.

## Every connection to the internet

As with any internet connection, the other side sees your internet address (IP).

### 1. Twitch account (only if you connect one)

- **Where:** `id.twitch.tv` (sign-in), `api.twitch.tv` (account, badges, viewer count), `eventsub.wss.twitch.tv` (chat and events).
- **When:** while you sign in, and then whenever the program is running with the account connected: an open line for chat and events, the viewer count once a minute, and a sign-in check once an hour.
- **What is sent:** the sign-in code and token, your account number and which events you want to receive. **Nothing is written to your chat or channel.** The permissions are read-only: chat, channel point rewards, followers, subscriptions, bits.
- **What is received:** chat messages, follows, subscriptions, bits, raids, channel point rewards, the viewer count, your account name and picture.
- **Turn it off:** Stream → Platforms → **Disconnect**.

### 2. YouTube account (coming soon; off in this version)

In the released version a YouTube account cannot be connected, and no request goes to Google for it. Once it opens, or if you build the program with your own Google registration, it works like this:

- **Where:** `oauth2.googleapis.com` (sign-in) and `www.googleapis.com` (YouTube Data API).
- **When:** while you sign in, and then, whenever the program is running with the account connected, it checks the sign-in once an hour. It asks whether you are live only while OBS is streaming or Chat is open on one of your devices, about every 2 minutes. While you are live it reads the chat about every 10–20 seconds and the viewer count once a minute.
- **What is sent:** the sign-in code and token, and the number of your broadcast and its chat. **Nothing is written to YouTube.** There is one permission, and it is read-only (`youtube.readonly`).
- **What is received:** chat messages, Super Chats, Super Stickers, memberships, the viewer count, your channel name and picture.
- **How it is used:** to show these to you on your own devices, to show alerts on your own stream, and to run the commands and automations you set up. It is not sent to YongaSoft. What you choose to show on your stream is seen by your viewers.
- **Turn it off:** Stream → Platforms → **Disconnect**.
- This feature uses YouTube API Services: [YouTube Terms of Service](https://www.youtube.com/t/terms), [Google Privacy Policy](https://policies.google.com/privacy).

### 3. Chat badges and account pictures (only with a connected account)

- **Where:** `static-cdn.jtvnw.net` (Twitch); once YouTube accounts open, also `yt3.ggpht.com` and `yt3.googleusercontent.com` (YouTube).
- **When:** when a badge or your account picture is shown.
- **What is sent:** only the request for the picture, without your sign-in. Your computer downloads it; your phone gets it from your computer. On the computer, pictures are kept in memory, not on disk.
- **Turn it off:** disconnect the account.

### 4. "Watch stream" preview (only when you open it)

- **Where:** `player.twitch.tv` (once YouTube accounts open, also `www.youtube.com`), the platform's own player.
- **When:** only after you press **Watch stream** in Chat while you are live, and until you close it or leave Chat.
- **What happens:** the device you are holding loads the player directly from the platform, as if you opened it on a web page. The player can load ads, use cookies and connect to the platform's other servers; the platform's own privacy policy applies there. The Twitch player opens only on the computer.
- **Turn it off:** close the preview, or never open it.

### 5. Multistream (off by default)

- **Where:** the streaming server addresses you type in yourself.
- **When:** while Multistream is on and OBS is streaming.
- **What is sent:** your stream (picture and sound) and the stream key of that platform. With an address that starts with `rtmps://` this is encrypted; with `rtmp://` it is not, so choose `rtmps://` if the platform offers it.
- **Turn it off:** Stream → Platforms → Multistream, all of it or platform by platform. Removing a platform deletes its key too.

### 6. Pages you open yourself

- Approval pages, links in the program and buttons that open a website open in **your own web browser**. From there on, the browser and that website are in charge.
- A program you start with a button (OBS, a game, …) makes its own connections; yongastream has no part in them.

### 7. New version notice (on by default)

- **When:** about a minute after the program starts, and **at most once a day**.
- **Where to:** GitHub's public release list (`api.github.com/repos/yongasoft/yongastream/releases`).
- **What is sent:** nothing about you. No account, version number, language or computer information; GitHub requires every request to carry a program name, and it says only `yongastream`. GitHub sees your internet address (IP).
- **What happens:** if there is a newer version, you get a notice in the program. It does **not** download or install anything. If you want the new version, you open the download page yourself, in your own browser.
- **To turn it off:** Settings → General → About → **Tell me about new versions**. When it is off, no request is made.

### 8. Two rare settings

- **OBS on another computer:** the program connects to OBS on this computer. If you type another address in the OBS settings, it connects there.
- **Old break screens with an internet picture:** if a break screen address in OBS contains a logo or background address on the internet (a leftover from old set-ups), OBS downloads that picture. The stream screens make no other outside connections.

### 9. What the program is built on (Electron)

yongastream runs on Electron, which contains the Chromium browser engine. The engine does a few things of its own:

- **Proxy search:** if "Automatically detect settings" is on in Windows, it asks your home network for a name called `wpad`. Normally your router answers this.
- **IPv6 check:** it looks whether your computer has an IPv6 route, using a Google address. In our measurement no data was sent.
- **Spell checker:** Electron's documentation says that its built-in spell checker can download a dictionary file from Chromium's servers. In our short test on a Windows computer in Turkish, no download happened; we have not tested other languages. This version has no switch to turn it off.

## What we measured

On 10 December 2026 the program ran for 6 minutes in a test set-up, with no account connected, and the connections of all its processes were recorded: none went to the internet. Twitch accounts and the daily new version check were added after that measurement, and connections with an account, Multistream or a phone **have not been measured yet**; what is written above about them comes from reading the code. You can repeat the measurement: `npm run ag-olcumu`.

## Sending something to us

- **Report a problem** and the stream performance summary only save a file on your computer. Nothing is sent unless you send it yourself. Have a look at the file first.
- If you write to contact@yongasoft.com or open an issue on GitHub, we see what you wrote. Issues on GitHub are public, and GitHub's own privacy policy applies there. The same is true when you download the program from GitHub.

## Your viewers' data

A viewer's name and message, and the photos and clips you take, can contain personal data of other people. You decide what to show on stream and what to keep or share; the rules of your own country apply to that.

## Deleting your data

- **A connected account:** **Disconnect** deletes the sign-in from this computer and asks the platform to end the permission. If the platform cannot confirm it, the program tells you. You can always check it yourself: Twitch → Settings → Connections, or [your Google account's connections](https://myaccount.google.com/connections) and the [Google security settings](https://security.google.com/settings/security/permissions).
- **Your buttons, settings, pairings and accounts:** Settings → General → **Reset data**. A backup is made first. Backups (the `yedekler` folder under `%APPDATA%\yongastream`), your photos and clips, screenshots, files in the Yonga Library, the error log, the OBS connection settings, the certificate, window settings, the program's encryption key and cookies of the stream preview stay; if you want nothing to remain, close the program and delete the `%APPDATA%\yongastream` folder, the `%LOCALAPPDATA%\yongastream-updater` folder (a copy of the installer) and the edit marker files in OBS's recording folder.
- **Uninstalling:** you are asked whether your settings should be deleted too. **Yes** deletes the whole `%APPDATA%\yongastream` folder, backups included. Edit markers in OBS's recording folder stay, and a copy of the installer may stay in `%LOCALAPPDATA%\yongastream-updater`. It does not end the permission on the platform, so press **Disconnect** first.
- **On the phone:** delete the site data of the app in the browser, and the yongastream certificate in the phone's settings if you installed it.

## Changes and contact

When the program starts making a new connection, this page is updated with the release, and the date at the top changes.

Questions: contact@yongasoft.com (YongaSoft)
