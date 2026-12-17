<p align="center">
  <a href="README.md"><img src="logo/dugme-en-secili.svg" alt="English" height="28"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr.svg" alt="Türkçe" height="28"></a>
  <a href="README.de.md"><img src="logo/dugme-de.svg" alt="Deutsch" height="28"></a>
  <a href="README.es.md"><img src="logo/dugme-es.svg" alt="Español" height="28"></a>
  <a href="README.fr.md"><img src="logo/dugme-fr.svg" alt="Français" height="28"></a>
  <a href="README.pt-br.md"><img src="logo/dugme-pt-br.svg" alt="Português" height="28"></a>
  <a href="README.ru.md"><img src="logo/dugme-ru.svg" alt="Русский" height="28"></a>
  <a href="README.id.md"><img src="logo/dugme-id.svg" alt="Indonesia" height="28"></a>
  <a href="README.ja.md"><img src="logo/dugme-ja.svg" alt="日本語" height="28"></a>
</p>

<p align="center">
  <img src="logo/yonga-logo.svg" alt="yongastream" width="120">
</p>

# yongastream

**Turns your phone or tablet into a remote control for your PC.** Press a button on the phone: a macro runs on your computer, a program opens, the volume changes. If you stream, connect OBS Studio as well: the scene changes, the microphone mutes, the break screen opens, the camera goes full screen. A streamer with a single monitor can run everything from the phone without leaving the game.

**OBS is not required.** Buttons, macros, audio and window control work without it; connecting OBS adds the streaming features.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/indir-en.svg" alt="Download for Windows" height="64"></a>
</p>

<p align="center">
  <img src="logo/ekran/en-phone.png" alt="Button panel on a phone" width="190">
  <img src="logo/ekran/en-pc.png" alt="Panels on the PC" width="640">
</p>

- **No yongastream account, no cloud.** Your data stays on your own computer, and the phone connects over your home Wi-Fi. The internet is for the features you turn on: a Twitch account, Multistream, links; once a day the program also checks for a new version, which you can turn off ([every connection](PRIVACY.md)).
- **Nothing to install on the phone.** It opens in the phone's browser; you can add it to the home screen.
- **No key emulation:** OBS commands go through OBS's own WebSocket feature, so it works while a game is in the foreground.
- **Anyone can read the code.** You (or someone you trust) can check what it does. License below.

> **Status: first open beta.** It has had little testing with real OBS set-ups, phones and accounts. Try it once before an important stream. **We are waiting for your feedback:** [Issues](../../issues) or contact@yongasoft.com. **Windows only** for now.

| Language | Translation |
|---|---|
| **Turkish** | Original language |
| All others | AI translation |

---

## What it can do

- **Button panel:** switch scenes, mute/unmute, show/hide sources, toggle filters, pick a transition, start/stop stream, recording, replay, virtual camera, studio mode, screenshot. Important buttons can be "hold to press" or have a countdown.
- **Break mode and full-screen camera:** one button for the break scene with microphones muted; the camera goes full screen with a smooth fade.
- **Stream screens:** starting-soon, break and short-break screens (countdown, bell sound), social media banner. Added to OBS with one click, updated live. They come with a ready design; you can replace it with your own image.
- **Twitch account (optional; YouTube accounts are coming soon):** chat on your phone and computer; follows, subscriptions, bits and raids; the viewer count; a preview of your own stream. The program only reads, it never writes to your chat. Tested with a real account (13.12.2026), but only a little so far.
- **Alerts on stream:** a short screen with a picture, the name and a sound when someone follows, subscribes, gifts a subscription, sends bits or raids. Internet addresses in viewers' messages are filtered; you can add words to hide.
- **Chat commands (experimental):** a viewer types `!name` and a macro you chose runs; you decide who may use it and how often. Little tested on a real stream so far; if you try it, tell us.
- **Multistream (experimental):** sends the one stream from OBS to several platforms without re-encoding it. Each platform has its own rules about streaming elsewhere at the same time; check them before you turn it on.
- **Info banners, progress bars, counters and lists** on stream, controlled from the phone.
- **Photo and clip:** one button takes a photo or a clip of the stream moment.
- **Edit markers:** while recording, drop markers such as "cut here" or "fix the sound"; they are saved next to the recording as a file your editing program can open too (Premiere and Final Cut).
- **Sound effects:** play sounds such as applause, a bell or a horn with a button.
- **Macros (Windows):** keyboard shortcuts, multi-step macros, media keys, open program/file/folder/site, canned text; PC volume and microphone, switching the audio output, per-program volume; wheels and sliders; buttons that change by themselves depending on the program in front.
- **Touchpad, keyboard and windows:** use the phone as a touchpad or keyboard, see the open programs and bring them to the front.
- **Automations:** a list of steps that runs in order, from a button or by itself when something happens.
- **OBS from the phone:** scene contents, adding sources and editing their settings, volume, audio device, filters (hold a button for 1 second). New scenes from a ready layout; an audio mixer for OBS and Voicemeeter.
- **Indicators:** stream health (bitrate, dropped frames), PC (CPU, FPS, disk), clock, break timer.
- **Several devices:** phone, tablet and PC connect at once and all show the same state. Each device can get its own layout and pages, and a role (trigger only, locked page, …).
- **Panels (on the PC):** drag, resize, colour and icon buttons inside a frame that has the exact size of each device.

## What each page does

The program's left menu has **5 headings and 22 pages**. The icons are the same as in the program.

| Heading | Pages under it |
|---|---|
| <img src="logo/menu/canli.svg" alt="" width="28"> **Stream** | 1. OBS · 2. Mixer · 3. Chat · 4. Screens · 5. Indicators · 6. Platforms · 7. Chat commands |
| <img src="logo/menu/birlestir.svg" alt="" width="28"> **Functions** | 1. Macros · 2. Programs · 3. Sound effects · 4. Automations |
| <img src="logo/menu/kartlar.svg" alt="" width="28"> **Library** | 1. My own buttons · 2. Categories · 3. Button templates · 4. Ready-made buttons |
| <img src="logo/menu/tablet.svg" alt="" width="28"> **Panels** | 1. Panels · 2. Page by program · 3. Devices |
| <img src="logo/menu/ayar.svg" alt="" width="28"> **Settings** | 1. General · 2. Connections · 3. Guide · 4. Debug |

### <img src="logo/menu/canli.svg" alt="" width="24"> Stream

This is where you run your live stream.

| | Page | What you do here |
|---|---|---|
| <img src="logo/menu/katman.svg" alt="" width="28"> | **1. OBS** | Switch scenes; add, hide and reorder sources. Create a new scene from a ready layout. |
| <img src="logo/menu/mikser.svg" alt="" width="28"> | **2. Mixer** | See the audio in OBS live, turn it down or mute it. If Voicemeeter is installed, you control it here too. |
| <img src="logo/menu/sohbet.svg" alt="" width="28"> | **3. Chat** | Read your stream's chat. Shown while your Twitch account is connected. |
| <img src="logo/menu/ekran.svg" alt="" width="28"> | **4. Screens** | Prepare the starting-soon, break and short-break screens, the social banner and the scrolling text, and send them to OBS. |
| <img src="logo/menu/seviye.svg" alt="" width="28"> | **5. Indicators** | Set up the counters, lists, info banners and progress bars shown on stream. |
| <img src="logo/menu/site.svg" alt="" width="28"> | **6. Platforms** | Connect your Twitch account, set up follow and subscription alerts, turn on Multistream. |
| <img src="logo/menu/fotograf.svg" alt="" width="28"> | **7. Chat commands** (experimental) | Choose what happens when a viewer types a command such as `!photo`. |

### <img src="logo/menu/birlestir.svg" alt="" width="24"> Functions

This is where you prepare what your buttons will do.

| | Page | What you do here |
|---|---|---|
| <img src="logo/menu/birlestir.svg" alt="" width="28"> | **1. Macros** | Build an action from steps: keys, opening a program, sound, text. Wheels and sliders are here too. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Programs** | Add a program, turn its shortcuts into buttons, set up a wheel just for it. |
| <img src="logo/menu/nota.svg" alt="" width="28"> | **3. Sound effects** | Play sounds such as applause, a bell or a horn with a button. |
| <img src="logo/menu/degnek.svg" alt="" width="28"> | **4. Automations** | Put several actions in order; they run from a button or by themselves when something happens. |

### <img src="logo/menu/kartlar.svg" alt="" width="24"> Library

This is where you keep your buttons.

| | Page | What you do here |
|---|---|---|
| <img src="logo/menu/yildiz.svg" alt="" width="28"> | **1. My own buttons** | Save a button you made and use it again on another panel. |
| <img src="logo/menu/klasor.svg" alt="" width="28"> | **2. Categories** | Sort your buttons into groups. |
| <img src="logo/menu/kopyala.svg" alt="" width="28"> | **3. Button templates** | Save a button look you like. |
| <img src="logo/menu/katman.svg" alt="" width="28"> | **4. Ready-made buttons** | Turn everything in OBS into buttons with one press. |

### <img src="logo/menu/tablet.svg" alt="" width="24"> Panels

This is where you decide what your phone shows.

| | Page | What you do here |
|---|---|---|
| <img src="logo/menu/tablet.svg" alt="" width="28"> | **1. Panels** | Drag buttons into a frame the size of your phone, arrange them and send them to the phone. |
| <img src="logo/menu/gecis.svg" alt="" width="28"> | **2. Page by program** | Change the page on the phone depending on the program in front on the PC. |
| <img src="logo/menu/telefon.svg" alt="" width="28"> | **3. Devices** | Connect a phone with a QR code, choose its permissions and what it shows. |

### <img src="logo/menu/ayar.svg" alt="" width="24"> Settings

The program's own settings.

| | Page | What you do here |
|---|---|---|
| <img src="logo/menu/ayar.svg" alt="" width="28"> | **1. General** | OBS connection, appearance, language, backup, reset, Test bot and Report a problem. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Connections** | The place for services other than platform accounts; empty in this version. |
| <img src="logo/menu/rehber.svg" alt="" width="28"> | **3. Guide** | Find an explanation and a step-by-step demonstration of every feature. |
| <img src="logo/menu/bocek.svg" alt="" width="28"> | **4. Debug** | See the latest commands, errors and stream performance. |

<img src="logo/menu/zil.svg" alt="" width="24"> The **bell** at the bottom of the menu shows notifications and news of a new version.

### What it does not do

- It does not write to your chat or post anything from your account; it only reads.
- It does not make you install an app on the phone or sign up for anything.
- It does not send us your data.
- It does not update itself; it tells you about a new version and you install it.
- Chat and alerts work **only with Twitch** for now. YouTube accounts are coming soon; Kick is planned and not available yet.
- It is not for use over the internet, from outside your home network.

## How to use it on the phone

On the phone the whole screen is for your buttons; no menu takes up space. You get everywhere from the **thin bar at the very bottom**.

### 1. The thin bar at the bottom

<table><tr><td width="400"><img src="logo/ekran/en-tel-cubuk.png" alt="The bar at the bottom of the screen, enlarged" width="380"></td><td>

It has three parts:

- **(1) Left:** tap to go to the **previous panel**.
- **(2) Middle:** tap to open the **Panel hub**.
- **(3) Right:** tap to go to the **next panel**.

The colour of the left and right parts is the colour of the panel you will go to. The small line in the middle shows OBS: green means connected, red means not connected.

You can also change panels without touching the bar, by swiping the screen left or right.

</td></tr></table>

### 2. Panel hub

This is the program's main menu on the phone. **To open it, tap the middle of the bar once.**

<table><tr><td width="290"><img src="logo/ekran/en-tel-merkez.png" alt="Panel hub" width="270"></td><td>

- **(1) Panels:** all your button pages are here. Tap one to open it. Hold and drag to change their order.
- **(2) Recent panels:** shows your panels as small pictures (see 4).
- **(3) Sections:**
  - **Macro:** your macro buttons
  - **Screens:** the starting-soon and break screens you show on stream
  - **OBS:** your scenes and what is in them
  - **Mixer:** volume levels
  - **Settings:** settings of the program and of this phone
  - **Chat:** shown here if your streaming account is connected
- **(4) Reload:** loads the page again if something on the screen gets stuck.

**To close it,** pull it down, tap an empty area or press the phone's back button. The back button also takes you from a section back to your buttons.

</td></tr></table>

### 3. If you have many panels: hold and slide

<table><tr><td width="290"><img src="logo/ekran/en-tel-cubuk-tut.png" alt="Holding the middle of the bar and sliding" width="270"></td><td>

1. **Hold the middle** of the bar. The colours of your panels line up in the bar **(2)**.
2. Without lifting your finger, **slide left or right**. A small picture and the name of the selected panel appear above your finger **(1)**.
3. **Let go** at the one you want; that panel opens.

</td></tr></table>

### 4. Recent panels

<table><tr><td width="290"><img src="logo/ekran/en-tel-son-paneller.png" alt="Recent panels" width="270"></td><td>

It works like your phone's "recent apps" screen. Panel hub → **Recent panels**.

- **Tap** a card **(1):** you go to that panel.
- **Flick** a card **up:** the panel is hidden on this phone. It is not deleted; bring it back with **Undo** at the bottom or from the Panel hub.

</td></tr></table>

### 5. Buttons: tap or hold

<table><tr><td width="290"><img src="logo/ekran/en-tel-dugme.png" alt="Buttons with a gear in the corner" width="270"></td><td width="290"><img src="logo/ekran/en-tel-dugme-ayar.png" alt="The settings that open when you hold the microphone button" width="270"></td></tr></table>

- **Tap:** the button does its job. Tap the microphone and it mutes; tap again and it is back on.
- **Hold a button with a small gear in the corner (1) for 1 second:** its settings open (picture on the right). Change the volume and press **Confirm and send**.
- **A button marked "HOLD"** is protected against accidental presses; you have to hold it for it to work.

What the phone shows depends on the permissions you gave that device on the PC. Everything is the same on a tablet, only the screen is wider.

## Requirements

- Windows 10 or 11
- PC and phone on the **same home Wi-Fi**; on Windows the network profile must be "Private".
- Optional, for the streaming features: OBS Studio 30 or newer (the WebSocket feature is built in)
- **The program also works without internet.** Buttons, macros, audio and OBS control run over your home Wi-Fi. **What is the internet needed for?** Connecting to streaming platforms (streaming, chat, alerts), buttons that open websites, and news of a new version. Chat and alerts are only available for Twitch for now; YouTube is coming soon, Kick is planned.

The panel opens in the browser of other devices on the same network. For the buttons to work, a certificate is installed once on the device:

| Device | Certificate | Add to home screen | Tested |
|---|---|---|---|
| Android phone / tablet | Install once | Yes | Yes |
| iPhone / iPad | Install once | Yes | Not yet; if you try it, tell us |
| Mac or another computer | Install once | Not needed | Not yet; if you try it, tell us |

## Installation

1. **Only download it from this page.** Get the newest `yongastream-kurulum-x.y.z.exe` from the [latest release page](https://github.com/yongasoft/yongastream/releases/latest) and run it.
2. **Windows may show "Windows protected your PC / Unknown publisher".** The program is not code-signed yet (signing is a separate paid process). Choose **More info → Run anyway**.
   - If you do not trust it, you can read the code and build it yourself (see "Development"). The release page shows the file's checksum (SHA-256) and the commit it was built from.
3. The first page of the installer says what the program does and does not do. Please read it.

## First use

1. **Connect the phone:** scan the QR code under Panels → Devices with the phone camera. Then **install a security certificate on the phone once** (the steps are on screen). After that you can use the panel in the browser or from the home screen. **Without it the panel only shows the status and the buttons do not work;** the reason is below, under *What protects you*. If you first chose to continue without encryption: install the certificate, remove the phone's access under Panels → Devices and pair it again.
2. **If you use OBS, connect it (optional):** close OBS and press *Connect OBS* on first start or in Settings → General. The program writes to OBS's WebSocket settings file: it turns WebSocket on and, if there is no password, sets a random one (an existing password is left alone); then it opens OBS and connects. To do it yourself: OBS → Tools → WebSocket Server Settings → *Enable WebSocket server*. You do not have to copy the password: yongastream reads it from OBS's own settings.
3. **Create the OBS buttons:** under Library → Ready-made buttons, *Pull from OBS* turns everything in OBS into ready buttons.

4. **If you want chat and alerts, connect your account (optional):** Stream → Platforms → *Connect account*. You sign in on the platform's own page; your password never reaches the program. **YouTube accounts cannot be connected in this version; that is coming soon** (the row says *Coming soon*). You can still send your stream to YouTube with Multistream.

### Using another computer as a panel

You can also turn a spare laptop into a panel; nothing is installed there, a browser is enough. For now it takes a few more steps than a phone; we plan to make it easier later. It has not been tested on a real second computer yet; if you try it, write to us.

1. Both computers must be on the same home network. Find the IP address of **the computer where yongastream is installed**. Any one of these ways is enough:
   - **With your phone (easiest):** scan the QR code under Panels → Devices with the phone. Look at the address at the top of the page that opens: the numbers with dots before the colon (`:`) are the IP address. You do not need to do anything else on the phone.
   - **In the Windows settings:** Settings → Network & internet → Wi-Fi (or Ethernet if you use a cable) → the properties of your connection → *IPv4 address*.
   - **With a command:** type `cmd` in the Start menu, press Enter and type `ipconfig` in the window that opens. Look at the *IPv4 Address* line.

   On a home network the address usually starts with `192.168.`. If you see more than one, take the one under Wi-Fi or Ethernet, not the one of a VPN. The address can change over time; if it stops connecting, look it up again.

2. In the browser of the other computer, type this address with your own IP address: `http://IP-ADDRESS:8787/kurulum.html`
3. Install the certificate once by following the steps on the page that opens (there are separate steps for Windows and Mac). Without it the buttons do not work.
4. When the panel opens, type the 8-letter code shown under Panels → Devices on the computer where yongastream is installed, and allow the connection there.
5. **You are connected.** The panel works as it does on a phone: you click a button and the job is done on the computer where yongastream is installed. On that computer you choose which buttons appear, under Panels → Panels. Bookmark the page in the browser; next time just open it, you do not repeat these steps.

More help is built into the program: **Settings → Guide**.

<p align="center">
  <img src="logo/ekran/en-guide.png" alt="Guide" width="640">
</p>

## Security and transparency

This program builds a bridge between your phone and your computer. Before you trust a program like that, you have the right to know what it does. Below we wrote down, as it is, what we do, what we do not do and what we do not know.

### How this program was written

I am not a software developer. The idea, the design and the way the program works are mine; all of the code was written by Claude Code, an AI tool. My job was to decide what to build, to research security standards and ask for them to be applied, and to test the result.

The whole story, told a little less seriously: [How this program came to be](WHY.md).

What was done for security: when you open the app from the home screen shortcut, the connection between your phone and your computer is encrypted, a device connected without encryption can only look, only devices you approve can connect, buttons and macros have no free-form command line, and the program goes through automated security checks.

Still, no program is 100% secure, and I cannot guarantee that this one is. That is why anyone can read the code and check it. If you find a problem, write to contact@yongasoft.com; I will fix it as quickly as I can and publish the fix in a new release.

I do not accept code changes from outside. The reason is security: I do not want a setup where I cannot be sure who added what to the code.

### Where your data is

- **Your settings and sign-ins stay on your own computer.** There is no yongastream account. No data comes to us; no tracking, no statistics, no ads.
- **With no account connected, the program made no internet connection in our measurement** (10.12.2026): it ran for 6 minutes in a test set-up and the connections of all its processes were recorded; all of them went to this computer and the home network. The daily new version check was added after that. Connections with an account, Multistream or a phone have not been measured yet. You can run the same measurement yourself: `npm run ag-olcumu`.
- **What uses the internet is what you turn on:** a connected **Twitch account** (while it is connected, the program talks to Twitch), the **stream preview**, **Multistream** (your stream goes to the addresses you typed) and links, which open in your own browser. The engine the program is built on (Electron) also does a few things of its own.
- **The full list, with how to turn each one off:** [PRIVACY.md](PRIVACY.md). New version notice: at most once a day the program asks GitHub whether there is a newer version. Nothing about you is sent (GitHub sees your IP address), nothing is downloaded or installed, and you can turn it off in Settings → General → About.
- Your phone connects to the program over your home network (Wi-Fi), not over the internet.

### What protects you

- **Only devices you approve can connect.** You pair a phone once, sitting at the computer; the pairing code works only once.
- **When you open the app from the home screen shortcut, the connection is encrypted.** The same is true in the browser of a phone that has the certificate. A device connected without encryption can only look, it cannot do anything. The encrypted connection uses the newest encryption version (TLS 1.3); older ones are refused. The key exchange uses a method that is also designed to resist future quantum computers.
- **Why do we ask for a certificate?** Without it, the phone and the computer talk over your home network unencrypted. Someone on the same Wi-Fi could read that traffic, copy your phone's identity and press the buttons in your place: end your stream or run a macro on your computer. That is why a phone without the certificate is only allowed to look. Even then, someone on the same network could read what the panel shows. The certificate is valid only between your phone and this computer, on home network addresses; it does not affect any other connection on your phone, and you can remove it whenever you want.
- **Buttons and macros only do the actions that were defined.** Macros have no free-form command line; program and file paths are defined only at the computer. **Note:** using the phone as a keyboard or touchpad is like sitting at the computer; a phone with the keyboard on can also run programs and commands. The keyboard is always on for Owner devices, works on a Normal device only if you allow it at the computer, and never works on a Locked device. The touchpad (mouse) is also on for Normal devices; make a device you do not trust Locked: there the touchpad works only if you put it on the device's locked page. Give the Owner role and the keyboard permission only to your own devices.
- **Every device has a permission level.** You can let a device only press buttons, or lock it to a single page.
- **Your passwords are stored encrypted.** Your stream keys, platform sign-ins and an OBS password you type in yourself are kept on your computer with AES-256, behind Windows' own protection; copied to another computer, the files cannot be opened. If the program reads the OBS password from OBS, it keeps no copy; the password stays in OBS's own settings file. None of these are ever sent to the phone.

### How we checked

- **Security audit:** automated checks run against a copy of the program (is weak encryption refused, can an unpaired device get in, can a device without permission change settings, are passwords readable on disk). Last run (16.12.2026): 489 passed, 0 failed, 2 skipped. One check that is not about security (the "program could not start" warning window staying on top) fails now and then; it failed in the run before this one, and the cause is not found yet.
- **Attack test:** scenarios that act like someone with bad intentions (guessing the code, pretending to be another device, raising its own permissions). Last run (16.12.2026): 58 scenarios, all 901 checks passed, 0 failed.
- **Separate review:** changes that touch security are read again by a separate AI session that did not write them, looking for holes.
- These tools are published with the code; you can run them on your own computer and see the same result (`npm run guvenlik-denetim`, `npm run saldiri-denemesi`).

### What we did not do, and known gaps

- **No independent security company has audited this program.** We wrote the checks above and we ran them.
- Twitch has been tested with a real account (13.12.2026), but only a little; the newest features have also had little testing with real OBS and phones.
- The program has not been tested against a real attacker; the tests are the scenarios we could think of.
- Some phone browsers choose 128-bit instead of 256-bit encryption; the program cannot prevent this at the moment. 128-bit is common today and not broken, but our goal was 256.
- The connection was not measured on an iPhone.
- The program is in development (beta). Try it once before an important stream.

### What you can do

- Use the program on your own home network; do not use it on public or shared Wi-Fi (cafés, dorms, hotels).
- Give full permission only to your own device.
- In the program, Panels → Devices → Paired devices shows whether the connection is encrypted; the *Security report* button there writes the protections and the checks made at that moment to a file.
- Do not use macros in games or programs where they could get your account banned. What you do with the program is your responsibility.

### Technical details

- It opens two ports on your PC: **8787** and **8788**. The Windows firewall rule added by the installer allows them only on private (home) networks. **Do not open ports on your router.**
- A certificate specific to your PC is generated for the home network; it is valid only for home-network addresses.
- Settings are stored in `%APPDATA%\yongastream`.
- All technical details (methods used, what is stored where, threat model): [SECURITY-DETAILS.md](SECURITY-DETAILS.md).

### If you find a problem

- **If you found a security hole, please do not post it publicly.** Report it privately first: contact@yongasoft.com (details: [SECURITY.md](SECURITY.md)). The fix is announced when it is released.
- Fixes go into the newest release; always use the newest release.
- I cannot promise a response time; I am one person. I answer as quickly as I can.

## Bug reports

- **Bug reports are welcome:** use the [Issues](../../issues) page. *What I did, what happened* and the program's **Copy log** output are enough. Please do not paste stream keys, passwords or personal data.
- **Code contributions are not accepted** (the reason is above). Pull requests will be closed; ideas are welcome as issues.

## Known limits

- Windows only.
- If your PC's home-network address (IP) changes, you may need to scan the QR code again. Giving the PC a fixed IP in your router avoids this.
- After an update, the yongastream screens in OBS refresh themselves on first save (they look empty for a moment). Do not update during a stream.
- If the PC goes to sleep, the program stops too.

## Development (reading or building the code yourself)

The code uses Turkish names (files, variables). Folders:

- `sunucu/`: the server on your PC (OBS connection, phone connection, pairing, certificate, roles)
- `arayuz/`: panel, editor, settings; `arayuz/turkmorfizm/` is the visual engine, `arayuz/dil/` the language files
- `mevcut/`: stream screens added to OBS as browser sources
- `masaustu/`: the Windows program (Electron)
- `araclar/`: audit and test tools (security audit, attack test, network measurement, …)

You need [Node.js](https://nodejs.org) 22.12 or newer: `npm install`, then `npm run program`.

In a copy you build yourself, Twitch shows "not ready yet" and YouTube "Coming soon": our app registrations are not in the repository. To use them, register your own app, put its file in `sunucu/baglantilar/` and restart the program:

- **Twitch:** register an application in the [Twitch developer console](https://dev.twitch.tv/console/apps) and choose **Public** as the client type. Write `{"client_id": "…"}` into `twitch-kimlik.json`. No client secret is needed.
- **YouTube:** create a project in [Google Cloud](https://console.cloud.google.com), enable **YouTube Data API v3**, fill in the OAuth consent screen and add your account as a test user. Then create an OAuth client of type **TVs and Limited Input devices**, download its JSON file and save it as `youtube-kimlik.json`.

Do not share these two files or add them to a repository. `npm run paketle` does not put the YouTube file into the package.

## License

**Anyone can read the code; commercial use and selling are not allowed.** [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) plus the YongaSoft Additional Terms. Full text: [LICENSE](LICENSE). This is not an "open source" license in the usual sense: the rights are limited as below.

- You may read, download, run and change the code for yourself.
- You may use it for your own streams, even if your channel earns money.
- You may not sell or rent it, or put it in a paid product or service.
- You may share it free of charge, together with the whole LICENSE file. If you share a changed version: give its source code too, free of charge, use a different name, do not use the yongastream logo or application icon, and say clearly that it is not the official version.
- The names "yongastream", "Yonga" and "YongaSoft" and the logo may not be used without permission; a truthful note such as "based on yongastream" is fine.
- For any other use: contact@yongasoft.com

Third-party licenses: [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

This program is not affiliated with or endorsed by Kick, Twitch, YouTube, the OBS Project or any other company; their names appear only to describe compatibility.

## Disclaimer

The program is provided as is. The buttons control your real stream; use is at your own risk.

---

Contact: contact@yongasoft.com · Owner: YongaSoft
