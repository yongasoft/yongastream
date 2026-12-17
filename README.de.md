<p align="center">
  <a href="README.md"><img src="logo/dugme-en.svg" alt="English" height="28"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr.svg" alt="Türkçe" height="28"></a>
  <a href="README.de.md"><img src="logo/dugme-de-secili.svg" alt="Deutsch" height="28"></a>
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

**Macht dein Handy oder Tablet zur Fernbedienung für deinen PC.** Drück einen Button auf dem Handy: Auf deinem Computer läuft ein Makro, ein Programm öffnet sich, die Lautstärke ändert sich. Wenn du streamst, verbinde zusätzlich OBS Studio: Die Szene wechselt, das Mikrofon wird stummgeschaltet, der Pausenbildschirm öffnet sich, die Kamera geht auf Vollbild. Wer mit nur einem Monitor streamt, kann alles vom Handy aus steuern, ohne das Spiel zu verlassen.

**OBS ist nicht nötig.** Buttons, Makros, Audio und Fenstersteuerung funktionieren auch ohne; mit verbundenem OBS kommen die Streaming-Funktionen dazu.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/indir-de.svg" alt="Für Windows herunterladen" height="64"></a>
</p>

<p align="center">
  <img src="logo/ekran/de-phone.png" alt="Button-Panel auf einem Handy" width="190">
  <img src="logo/ekran/de-pc.png" alt="Panels am PC" width="640">
</p>

- **Kein yongastream-Konto, keine Cloud.** Deine Daten bleiben auf deinem eigenen Computer, und das Handy verbindet sich über dein WLAN zu Hause. Das Internet brauchst du nur für die Funktionen, die du einschaltest: ein Twitch-Konto, Multistream, Links; einmal am Tag prüft das Programm außerdem, ob es eine neue Version gibt, was du abschalten kannst ([alle Verbindungen](PRIVACY.md) (Englisch)).
- **Auf dem Handy musst du nichts installieren.** Es öffnet sich im Browser des Handys; du kannst es zum Startbildschirm hinzufügen.
- **Keine Tastenemulation:** OBS-Befehle laufen über die eigene WebSocket-Funktion von OBS, daher funktioniert es auch, wenn ein Spiel im Vordergrund läuft.
- **Jeder kann den Code lesen.** Du (oder jemand, dem du vertraust) kannst prüfen, was er tut. Lizenz weiter unten.

> **Status: erste offene Beta.** Sie wurde noch kaum mit echten OBS-Setups, Handys und Konten getestet. Probier sie einmal aus, bevor du einen wichtigen Stream startest. **Wir warten auf dein Feedback:** [Issues](../../issues) oder contact@yongasoft.com. Vorerst **nur für Windows**.

| Sprache | Übersetzung |
|---|---|
| **Türkisch** | Originalsprache |
| Alle anderen | KI-Übersetzung |

---

## Was es kann

- **Button-Panel:** Szenen wechseln, stumm schalten/Stummschaltung aufheben, Quellen ein-/ausblenden, Filter umschalten, einen Übergang wählen, Stream starten/beenden, Aufnahme, Wiederholung, virtuelle Kamera, Studiomodus, Screenshot. Wichtige Buttons können „zum Auslösen gedrückt halten“ oder einen Countdown haben.
- **Pausenmodus und Vollbild-Kamera:** ein Button für die Pausenszene mit stummgeschalteten Mikrofonen; die Kamera geht mit sanfter Überblendung auf Vollbild.
- **Stream-Bildschirme:** Gleich-geht’s-los-, Pausen- und Kurzpausen-Bildschirm (Countdown, Glockenton), Social-Media-Banner. Mit einem Klick zu OBS hinzugefügt, live aktualisiert. Sie kommen mit einem fertigen Design; du kannst es durch dein eigenes Bild ersetzen.
- **Twitch-Konto (optional; YouTube-Konten kommen bald):** Chat auf Handy und Computer; Follows, Abos, Bits und Raids; die Zuschauerzahl; eine Vorschau deines eigenen Streams. Das Programm liest nur, es schreibt nie in deinen Chat. Mit einem echten Konto getestet (13.12.2026), bisher aber nur wenig.
- **Alerts im Stream:** ein kurzer Bildschirm mit Bild, Name und Sound, wenn jemand folgt, abonniert, ein Abo verschenkt, Bits sendet oder raidet. Internetadressen in Nachrichten von Zuschauern werden gefiltert; du kannst Wörter zum Ausblenden hinzufügen.
- **Chat-Befehle (experimentell):** Ein Zuschauer tippt `!name`, und ein von dir gewähltes Makro läuft; du bestimmst, wer es nutzen darf und wie oft. Bisher kaum in einem echten Stream getestet; wenn du es ausprobierst, sag uns Bescheid.
- **Multistream (experimentell):** schickt den einen Stream aus OBS an mehrere Plattformen, ohne ihn neu zu codieren. Jede Plattform hat eigene Regeln dazu, gleichzeitig woanders zu streamen; lies sie nach, bevor du es einschaltest.
- **Info-Banner, Fortschrittsbalken, Zähler und Listen** im Stream, vom Handy aus gesteuert.
- **Foto und Clip:** ein Button macht ein Foto oder einen Clip vom Moment im Stream.
- **Schnittmarken:** Setz während der Aufnahme Marker wie „hier schneiden“ oder „Ton korrigieren“; sie werden neben der Aufnahme als Datei gespeichert, die auch dein Schnittprogramm öffnen kann (Premiere und Final Cut).
- **Soundeffekte:** Spiel Sounds wie Applaus, eine Glocke oder ein Horn per Button ab.
- **Makros (Windows):** Tastenkürzel, mehrstufige Makros, Medientasten, Programm/Datei/Ordner/Website öffnen, Textbausteine; PC-Lautstärke und Mikrofon, Wechsel des Audioausgangs, Lautstärke je Programm; Räder und Schieberegler; Buttons, die sich von selbst ändern, je nachdem, welches Programm vorne ist.
- **Touchpad, Tastatur und Fenster:** Nutz das Handy als Touchpad oder Tastatur, sieh die geöffneten Programme und hol sie nach vorn.
- **Automationen:** eine Liste von Schritten, die der Reihe nach läuft, per Button oder von selbst, wenn etwas passiert.
- **OBS vom Handy aus:** Szeneninhalte, Quellen hinzufügen und ihre Einstellungen ändern, Lautstärke, Audiogerät, Filter (Button 1 Sekunde gedrückt halten). Neue Szenen aus einem fertigen Layout; ein Audio-Mixer für OBS und Voicemeeter.
- **Anzeigen:** Stream-Zustand (Bitrate, verlorene Frames), PC (CPU, FPS, Festplatte), Uhr, Pausentimer.
- **Mehrere Geräte:** Handy, Tablet und PC verbinden sich gleichzeitig und zeigen alle denselben Zustand. Jedes Gerät kann sein eigenes Layout und eigene Seiten sowie eine Rolle bekommen (nur auslösen, gesperrte Seite, …).
- **Panels (am PC):** Buttons ziehen, in der Größe ändern, einfärben und mit Symbolen versehen, in einem Rahmen mit genau der Größe jedes Geräts.

## Was jede Seite macht

Das linke Menü des Programms hat **5 Überschriften und 22 Seiten**. Die Symbole sind dieselben wie im Programm.

| Überschrift | Seiten darunter |
|---|---|
| <img src="logo/menu/canli.svg" alt="" width="28"> **Stream** | 1. OBS · 2. Mixer · 3. Chat · 4. Bildschirme · 5. Anzeigen · 6. Plattformen · 7. Chat-Befehle |
| <img src="logo/menu/birlestir.svg" alt="" width="28"> **Funktionen** | 1. Makros · 2. Programme · 3. Soundeffekte · 4. Automationen |
| <img src="logo/menu/kartlar.svg" alt="" width="28"> **Bibliothek** | 1. Meine eigenen Buttons · 2. Kategorien · 3. Button-Vorlagen · 4. Fertige Buttons |
| <img src="logo/menu/tablet.svg" alt="" width="28"> **Panels** | 1. Panels · 2. Seite je Programm · 3. Geräte |
| <img src="logo/menu/ayar.svg" alt="" width="28"> **Einstellungen** | 1. Allgemein · 2. Verbindungen · 3. Anleitung · 4. Fehlersuche |

### <img src="logo/menu/canli.svg" alt="" width="24"> Stream

Hier steuerst du deinen Livestream.

| | Seite | Was du hier machst |
|---|---|---|
| <img src="logo/menu/katman.svg" alt="" width="28"> | **1. OBS** | Szenen wechseln; Quellen hinzufügen, ausblenden und neu anordnen. Eine neue Szene aus einem fertigen Layout erstellen. |
| <img src="logo/menu/mikser.svg" alt="" width="28"> | **2. Mixer** | Den Ton in OBS live sehen, leiser drehen oder stummschalten. Ist Voicemeeter installiert, steuerst du es hier auch. |
| <img src="logo/menu/sohbet.svg" alt="" width="28"> | **3. Chat** | Den Chat deines Streams lesen. Wird angezeigt, solange dein Twitch-Konto verbunden ist. |
| <img src="logo/menu/ekran.svg" alt="" width="28"> | **4. Bildschirme** | Den Gleich-geht’s-los-, den Pausen- und den Kurzpausen-Bildschirm, das Social-Banner und den Lauftext vorbereiten und an OBS senden. |
| <img src="logo/menu/seviye.svg" alt="" width="28"> | **5. Anzeigen** | Die Zähler, Listen, Info-Banner und Fortschrittsbalken einrichten, die im Stream erscheinen. |
| <img src="logo/menu/site.svg" alt="" width="28"> | **6. Plattformen** | Dein Twitch-Konto verbinden, Follow- und Abo-Alerts einrichten, Multistream einschalten. |
| <img src="logo/menu/fotograf.svg" alt="" width="28"> | **7. Chat-Befehle** (experimentell) | Festlegen, was passiert, wenn ein Zuschauer einen Befehl wie `!foto` tippt. |

### <img src="logo/menu/birlestir.svg" alt="" width="24"> Funktionen

Hier bereitest du vor, was deine Buttons tun sollen.

| | Seite | Was du hier machst |
|---|---|---|
| <img src="logo/menu/birlestir.svg" alt="" width="28"> | **1. Makros** | Eine Aktion aus Schritten bauen: Tasten, ein Programm öffnen, Ton, Text. Räder und Schieberegler gibt es hier auch. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Programme** | Ein Programm hinzufügen, seine Tastenkürzel in Buttons verwandeln, ein Rad nur für dieses Programm einrichten. |
| <img src="logo/menu/nota.svg" alt="" width="28"> | **3. Soundeffekte** | Sounds wie Applaus, eine Glocke oder ein Horn per Button abspielen. |
| <img src="logo/menu/degnek.svg" alt="" width="28"> | **4. Automationen** | Mehrere Aktionen in eine Reihenfolge bringen; sie laufen per Button oder von selbst, wenn etwas passiert. |

### <img src="logo/menu/kartlar.svg" alt="" width="24"> Bibliothek

Hier bewahrst du deine Buttons auf.

| | Seite | Was du hier machst |
|---|---|---|
| <img src="logo/menu/yildiz.svg" alt="" width="28"> | **1. Meine eigenen Buttons** | Einen selbst gemachten Button speichern und auf einem anderen Panel wiederverwenden. |
| <img src="logo/menu/klasor.svg" alt="" width="28"> | **2. Kategorien** | Deine Buttons in Gruppen sortieren. |
| <img src="logo/menu/kopyala.svg" alt="" width="28"> | **3. Button-Vorlagen** | Ein Button-Aussehen speichern, das dir gefällt. |
| <img src="logo/menu/katman.svg" alt="" width="28"> | **4. Fertige Buttons** | Alles in OBS mit einem Druck in Buttons verwandeln. |

### <img src="logo/menu/tablet.svg" alt="" width="24"> Panels

Hier entscheidest du, was dein Handy zeigt.

| | Seite | Was du hier machst |
|---|---|---|
| <img src="logo/menu/tablet.svg" alt="" width="28"> | **1. Panels** | Buttons in einen Rahmen in der Größe deines Handys ziehen, anordnen und ans Handy senden. |
| <img src="logo/menu/gecis.svg" alt="" width="28"> | **2. Seite je Programm** | Die Seite auf dem Handy wechseln, je nachdem, welches Programm am PC vorne ist. |
| <img src="logo/menu/telefon.svg" alt="" width="28"> | **3. Geräte** | Ein Handy per QR-Code verbinden, seine Berechtigungen und das, was es zeigt, festlegen. |

### <img src="logo/menu/ayar.svg" alt="" width="24"> Einstellungen

Die Einstellungen des Programms selbst.

| | Seite | Was du hier machst |
|---|---|---|
| <img src="logo/menu/ayar.svg" alt="" width="28"> | **1. Allgemein** | OBS-Verbindung, Aussehen, Sprache, Backup, Zurücksetzen, Testbot und Problem melden. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Verbindungen** | Der Ort für andere Dienste als Plattform-Konten; in dieser Version leer. |
| <img src="logo/menu/rehber.svg" alt="" width="28"> | **3. Anleitung** | Zu jeder Funktion eine Erklärung und eine Schritt-für-Schritt-Vorführung finden. |
| <img src="logo/menu/bocek.svg" alt="" width="28"> | **4. Fehlersuche** | Die letzten Befehle, Fehler und die Stream-Leistung ansehen. |

<img src="logo/menu/zil.svg" alt="" width="24"> Die **Glocke** unten im Menü zeigt Benachrichtigungen und Hinweise auf eine neue Version.

### Was es nicht macht

- Es schreibt nicht in deinen Chat und veröffentlicht nichts von deinem Konto aus; es liest nur.
- Es verlangt nicht, dass du eine App auf dem Handy installierst oder dich irgendwo anmeldest.
- Es schickt uns deine Daten nicht.
- Es aktualisiert sich nicht selbst; es sagt dir Bescheid, wenn es eine neue Version gibt, und du installierst sie.
- Chat und Alerts funktionieren vorerst **nur mit Twitch**. YouTube-Konten kommen bald; Kick ist geplant, aber noch nicht verfügbar.
- Es ist nicht für die Nutzung über das Internet gedacht, also von außerhalb deines Heimnetzes.

## So benutzt du es auf dem Handy

Auf dem Handy gehört der ganze Bildschirm deinen Buttons; kein Menü nimmt Platz weg. Überallhin kommst du über die **dünne Leiste ganz unten**.

### 1. Die dünne Leiste unten

<table><tr><td width="400"><img src="logo/ekran/de-tel-cubuk.png" alt="Die Leiste am unteren Bildschirmrand, vergrößert" width="380"></td><td>

Sie hat drei Teile:

- **(1) Links:** Tippen, um zum **vorherigen Panel** zu gehen.
- **(2) Mitte:** Tippen, um die **Panel-Zentrale** zu öffnen.
- **(3) Rechts:** Tippen, um zum **nächsten Panel** zu gehen.

Die Farbe des linken und rechten Teils ist die Farbe des Panels, zu dem du gehst. Der kleine Strich in der Mitte zeigt OBS an: Grün heißt verbunden, Rot heißt nicht verbunden.

Du kannst Panels auch wechseln, ohne die Leiste zu berühren, indem du auf dem Bildschirm nach links oder rechts wischst.

</td></tr></table>

### 2. Panel-Zentrale

Das ist das Hauptmenü des Programms auf dem Handy. **Zum Öffnen tippst du einmal auf die Mitte der Leiste.**

<table><tr><td width="290"><img src="logo/ekran/de-tel-merkez.png" alt="Panel-Zentrale" width="270"></td><td>

- **(1) Panels:** Hier sind alle deine Button-Seiten. Tipp eine an, um sie zu öffnen. Halten und ziehen, um die Reihenfolge zu ändern.
- **(2) Letzte Panels:** zeigt deine Panels als kleine Bilder (siehe 4).
- **(3) Bereiche:**
  - **Makro:** deine Makro-Buttons
  - **Bildschirme:** die Start- und Pausenbildschirme, die du im Stream zeigst
  - **OBS:** deine Szenen und was darin ist
  - **Mixer:** Lautstärken
  - **Einstellungen:** Einstellungen des Programms und dieses Handys
  - **Chat:** wird hier angezeigt, wenn dein Streaming-Konto verbunden ist
- **(4) Neu laden:** lädt die Seite neu, wenn auf dem Bildschirm etwas hängt.

**Zum Schließen** ziehst du sie nach unten, tippst auf eine leere Stelle oder drückst die Zurück-Taste des Handys. Die Zurück-Taste bringt dich auch aus einem Bereich zurück zu deinen Buttons.

</td></tr></table>

### 3. Wenn du viele Panels hast: halten und gleiten

<table><tr><td width="290"><img src="logo/ekran/de-tel-cubuk-tut.png" alt="Die Mitte der Leiste gedrückt halten und gleiten" width="270"></td><td>

1. **Halte die Mitte** der Leiste gedrückt. Die Farben deiner Panels reihen sich in der Leiste auf **(2)**.
2. **Gleite nach links oder rechts**, ohne den Finger abzuheben. Über deinem Finger erscheinen ein kleines Bild und der Name des gewählten Panels **(1)**.
3. **Lass los**, wo du hinwillst; dieses Panel öffnet sich.

</td></tr></table>

### 4. Letzte Panels

<table><tr><td width="290"><img src="logo/ekran/de-tel-son-paneller.png" alt="Letzte Panels" width="270"></td><td>

Es funktioniert wie die Ansicht „Zuletzt verwendete Apps“ deines Handys. Panel-Zentrale → **Letzte Panels**.

- **Tippen** auf eine Karte **(1):** Du gehst zu diesem Panel.
- Eine Karte **nach oben wischen:** Das Panel wird auf diesem Handy ausgeblendet. Es wird nicht gelöscht; hol es mit **Rückgängig** unten oder über die Panel-Zentrale zurück.

</td></tr></table>

### 5. Buttons: tippen oder halten

<table><tr><td width="290"><img src="logo/ekran/de-tel-dugme.png" alt="Buttons mit einem Zahnrad in der Ecke" width="270"></td><td width="290"><img src="logo/ekran/de-tel-dugme-ayar.png" alt="Die Einstellungen, die sich öffnen, wenn du den Mikrofon-Button gedrückt hältst" width="270"></td></tr></table>

- **Tippen:** Der Button erledigt seine Aufgabe. Tipp auf das Mikrofon, und es wird stummgeschaltet; tipp noch einmal, und es ist wieder an.
- **Einen Button mit kleinem Zahnrad in der Ecke (1) 1 Sekunde lang halten:** Seine Einstellungen öffnen sich (Bild rechts). Ändere die Lautstärke und drück auf **Bestätigen und senden**.
- **Ein Button mit der Aufschrift „HALTEN“** ist gegen versehentliches Drücken geschützt; du musst ihn gedrückt halten, damit er funktioniert.

Was das Handy zeigt, hängt von den Berechtigungen ab, die du diesem Gerät am PC gegeben hast. Auf einem Tablet ist alles gleich, nur der Bildschirm ist breiter.

## Voraussetzungen

- Windows 10 oder 11
- PC und Handy im **selben WLAN zu Hause**; unter Windows muss das Netzwerkprofil „Privat“ sein.
- Optional, für die Streaming-Funktionen: OBS Studio 30 oder neuer (die WebSocket-Funktion ist eingebaut)
- **Das Programm funktioniert auch ohne Internet.** Tasten, Makros, Ton und OBS-Steuerung laufen über dein WLAN zu Hause. **Wofür wird Internet gebraucht?** Für die Verbindung zu Streaming-Plattformen (Stream, Chat, Alerts), für Tasten, die Websites öffnen, und für den Hinweis auf eine neue Version. Chat und Alerts gibt es vorerst nur für Twitch; YouTube kommt bald, Kick ist geplant.

Das Panel öffnet sich im Browser anderer Geräte im selben Netzwerk. Damit die Tasten funktionieren, wird auf dem Gerät einmal ein Zertifikat installiert:

| Gerät | Zertifikat | Zum Startbildschirm hinzufügen | Getestet |
|---|---|---|---|
| Android-Handy / -Tablet | Einmal installieren | Ja | Ja |
| iPhone / iPad | Einmal installieren | Ja | Noch nicht; wenn du es ausprobierst, sag uns Bescheid |
| Mac oder anderer Computer | Einmal installieren | Nicht nötig | Noch nicht; wenn du es ausprobierst, sag uns Bescheid |

## Installation

1. **Lade es nur von dieser Seite herunter.** Hol dir die neueste `yongastream-kurulum-x.y.z.exe` von der [Seite der neuesten Version](https://github.com/yongasoft/yongastream/releases/latest) und führ sie aus.
2. **Windows zeigt eventuell „Der Computer wurde durch Windows geschützt / Unbekannter Herausgeber“.** Das Programm ist noch nicht per Code signiert (die Signierung ist ein eigener, kostenpflichtiger Vorgang). Wähle **Weitere Informationen → Trotzdem ausführen**.
   - Wenn du ihm nicht traust, kannst du den Code lesen und selbst bauen (siehe „Entwicklung“). Auf der Seite der Version stehen die Prüfsumme der Datei (SHA-256) und der Commit, aus dem sie gebaut wurde.
3. Die erste Seite des Installers sagt, was das Programm tut und was nicht. Bitte lies sie.

## Erste Schritte

1. **Das Handy verbinden:** Scanne den QR-Code unter Panels → Geräte mit der Handykamera. Installiere dann **einmal ein Sicherheitszertifikat auf dem Handy** (die Schritte stehen auf dem Bildschirm). Danach kannst du das Panel im Browser oder über den Startbildschirm nutzen. **Ohne Zertifikat zeigt das Panel nur den Status an, die Tasten funktionieren nicht;** der Grund steht unten im Abschnitt über deinen Schutz. Falls du zuerst ohne Verschlüsselung fortgefahren bist: Installiere das Zertifikat, entziehe dem Handy unter Panels → Geräte den Zugriff und kopple es neu.
2. **Wenn du OBS benutzt, verbinde es (optional):** Schließ OBS und drück beim ersten Start oder unter Einstellungen → Allgemein auf *OBS verbinden*. Das Programm schreibt in die WebSocket-Einstellungsdatei von OBS: Es schaltet WebSocket ein und setzt, falls es kein Passwort gibt, ein zufälliges (ein vorhandenes Passwort bleibt unberührt); danach öffnet es OBS und verbindet sich. Wenn du es selbst machen willst: OBS → Werkzeuge → WebSocket-Servereinstellungen → *WebSocket-Server aktivieren*. Du musst das Passwort nicht kopieren: yongastream liest es aus den eigenen Einstellungen von OBS.
3. **Die OBS-Buttons erstellen:** Unter Bibliothek → Fertige Buttons verwandelt *Aus OBS holen* alles in OBS in fertige Buttons.

4. **Wenn du Chat und Alerts willst, verbinde dein Konto (optional):** Stream → Plattformen → *Konto verbinden*. Du meldest dich auf der eigenen Seite der Plattform an; dein Passwort erreicht das Programm nie. **YouTube-Konten lassen sich in dieser Version nicht verbinden; das kommt bald** (in der Zeile steht *Demnächst*). Deinen Stream kannst du trotzdem mit Multistream an YouTube senden.

### Einen anderen Computer als Panel nutzen

Du kannst auch einen freien Laptop in ein Panel verwandeln; dort wird nichts installiert, ein Browser genügt. Im Moment sind es ein paar Schritte mehr als beim Handy; wir wollen das später einfacher machen. Auf einem echten zweiten Computer wurde es noch nicht getestet; wenn du es ausprobierst, schreib uns.

1. Beide Computer müssen im selben Heimnetz sein. Finde die IP-Adresse **des Computers, auf dem yongastream installiert ist**. Einer dieser Wege genügt:
   - **Mit dem Handy (am einfachsten):** Scanne den QR-Code unter Panels → Geräte mit dem Handy. Sieh dir oben die Adresse der Seite an, die sich öffnet: Die Zahlen mit Punkten vor dem Doppelpunkt (`:`) sind die IP-Adresse. Mehr musst du am Handy nicht tun.
   - **In den Windows-Einstellungen:** Einstellungen → Netzwerk und Internet → WLAN (oder Ethernet bei Kabel) → Eigenschaften deiner Verbindung → *IPv4-Adresse*.
   - **Mit einem Befehl:** Gib im Startmenü `cmd` ein, drücke Enter und gib im geöffneten Fenster `ipconfig` ein. Sieh in der Zeile *IPv4-Adresse* nach.

   Im Heimnetz beginnt die Adresse meist mit `192.168.`. Wenn mehrere erscheinen, nimm die unter WLAN oder Ethernet, nicht die eines VPN. Die Adresse kann sich mit der Zeit ändern; wenn keine Verbindung mehr zustande kommt, sieh noch einmal nach.

2. Gib im Browser des anderen Computers diese Adresse mit deiner eigenen IP-Adresse ein: `http://IP-ADRESSE:8787/kurulum.html`
3. Installiere das Zertifikat einmal mit den Schritten auf der Seite, die sich öffnet (für Windows und Mac getrennt beschrieben). Ohne Zertifikat funktionieren die Tasten nicht.
4. Wenn sich das Panel öffnet, gib den 8-stelligen Buchstabencode ein, der auf dem Computer mit yongastream unter Panels → Geräte steht, und erlaube dort die Verbindung.
5. **Du bist verbunden.** Das Panel funktioniert wie auf dem Handy: Du klickst auf eine Taste, und die Aufgabe wird auf dem Computer ausgeführt, auf dem yongastream installiert ist. Welche Tasten erscheinen, wählst du dort unter Panels → Panels. Speichere die Seite im Browser als Lesezeichen; beim nächsten Mal öffnest du nur noch dieses, ohne die Schritte zu wiederholen.

Weitere Hilfe ist ins Programm eingebaut: **Einstellungen → Anleitung**.

<p align="center">
  <img src="logo/ekran/de-guide.png" alt="Anleitung" width="640">
</p>

## Sicherheit und Transparenz

Dieses Programm baut eine Brücke zwischen deinem Handy und deinem Computer. Bevor du einem solchen Programm vertraust, hast du das Recht zu wissen, was es tut. Unten haben wir aufgeschrieben, so wie es ist, was wir tun, was wir nicht tun und was wir nicht wissen.

### Wie dieses Programm geschrieben wurde

Ich bin kein Softwareentwickler. Die Idee, das Design und die Funktionsweise des Programms stammen von mir; der gesamte Code wurde von Claude Code geschrieben, einem KI-Werkzeug. Meine Aufgabe war, zu entscheiden, was gebaut wird, Sicherheitsstandards zu recherchieren und ihre Umsetzung zu verlangen, und das Ergebnis zu testen.

Die ganze Geschichte, etwas weniger ernst erzählt: [Wie dieses Programm entstanden ist](WHY.de.md).

Was für die Sicherheit getan wurde: Wenn du die App über die Verknüpfung auf dem Startbildschirm öffnest, ist die Verbindung zwischen deinem Handy und deinem Computer verschlüsselt, ein unverschlüsselt verbundenes Gerät kann nur zusehen, nur Geräte, die du bestätigst, können sich verbinden, Buttons und Makros haben keine freie Kommandozeile, und das Programm durchläuft automatisierte Sicherheitsprüfungen.

Trotzdem ist kein Programm zu 100 % sicher, und ich kann nicht garantieren, dass dieses es ist. Deshalb kann jeder den Code lesen und prüfen. Wenn du ein Problem findest, schreib an contact@yongasoft.com; ich behebe es so schnell ich kann und veröffentliche die Korrektur in einer neuen Version.

Ich nehme keine Codeänderungen von außen an. Der Grund ist die Sicherheit: Ich möchte keine Situation, in der ich nicht sicher sein kann, wer was zum Code hinzugefügt hat.

### Wo deine Daten sind

- **Deine Einstellungen und Anmeldungen bleiben auf deinem eigenen Computer.** Es gibt kein yongastream-Konto. Keine Daten kommen zu uns; kein Tracking, keine Statistiken, keine Werbung.
- **Ohne verbundenes Konto hat das Programm bei unserer Messung keine Internetverbindung aufgebaut** (10.12.2026): Es lief 6 Minuten in einem Testaufbau, und die Verbindungen aller seiner Prozesse wurden aufgezeichnet; alle gingen an diesen Computer und das Heimnetz. Die tägliche Prüfung auf eine neue Version kam danach dazu. Verbindungen mit einem Konto, mit Multistream oder mit einem Handy wurden noch nicht gemessen. Du kannst dieselbe Messung selbst durchführen: `npm run ag-olcumu`.
- **Das Internet nutzt nur, was du einschaltest:** ein verbundenes **Twitch-Konto** (solange es verbunden ist, spricht das Programm mit Twitch), die **Stream-Vorschau**, **Multistream** (dein Stream geht an die Adressen, die du eingegeben hast) und Links, die sich in deinem eigenen Browser öffnen. Die Engine, auf der das Programm aufbaut (Electron), macht außerdem ein paar Dinge von sich aus.
- **Die vollständige Liste, mit dem Weg, jede einzelne abzuschalten:** [PRIVACY.md](PRIVACY.md) (Englisch). Hinweis auf eine neue Version: Höchstens einmal am Tag fragt das Programm GitHub, ob es eine neuere Version gibt. Es wird nichts über dich gesendet (GitHub sieht deine IP-Adresse), nichts wird heruntergeladen oder installiert, und du kannst es unter Einstellungen → Allgemein → Info abschalten.
- Dein Handy verbindet sich über dein Heimnetz (WLAN) mit dem Programm, nicht über das Internet.

### Was dich schützt

- **Nur Geräte, die du bestätigst, können sich verbinden.** Du koppelst ein Handy einmal, während du am Computer sitzt; der Kopplungscode funktioniert nur einmal.
- **Wenn du die App über die Verknüpfung auf dem Startbildschirm öffnest, ist die Verbindung verschlüsselt.** Das gilt auch im Browser eines Handys, auf dem das Zertifikat installiert ist. Ein unverschlüsselt verbundenes Gerät kann nur zusehen, es kann nichts tun. Die verschlüsselte Verbindung nutzt die neueste Verschlüsselungsversion (TLS 1.3); ältere werden abgelehnt. Der Schlüsselaustausch nutzt ein Verfahren, das auch darauf ausgelegt ist, künftigen Quantencomputern standzuhalten.
- **Warum verlangen wir ein Zertifikat?** Ohne Zertifikat sprechen Handy und Computer im Heimnetz unverschlüsselt miteinander. Jemand im selben WLAN könnte mitlesen, die Identität deines Handys kopieren und an deiner Stelle die Tasten drücken: deinen Stream beenden oder ein Makro auf deinem Computer ausführen. Deshalb darf ein Handy ohne Zertifikat nur zusehen. Selbst dann könnte jemand im selben Netzwerk mitlesen, was das Panel anzeigt. Das Zertifikat gilt nur zwischen deinem Handy und diesem Computer, für Adressen im Heimnetz; es beeinflusst keine andere Verbindung deines Handys, und du kannst es jederzeit entfernen.
- **Buttons und Makros führen nur die Aktionen aus, die festgelegt wurden.** Makros haben keine freie Kommandozeile; Programm- und Dateipfade werden nur am Computer festgelegt. **Hinweis:** Das Handy als Tastatur oder Touchpad zu benutzen ist, als säßest du am Computer; ein Handy mit eingeschalteter Tastatur kann auch Programme und Befehle ausführen. Die Tastatur ist bei Besitzer-Geräten immer an, funktioniert bei einem Normal-Gerät nur, wenn du es am Computer erlaubst, und funktioniert bei einem Gesperrt-Gerät nie. Das Touchpad (die Maus) ist bei Normal-Geräten ebenfalls an; stell ein Gerät, dem du nicht traust, auf Gesperrt: Dort funktioniert das Touchpad nur, wenn du es auf die gesperrte Seite des Geräts legst. Gib die Rolle Besitzer und die Tastaturberechtigung nur deinen eigenen Geräten.
- **Jedes Gerät hat eine Berechtigungsstufe.** Du kannst ein Gerät nur Buttons drücken lassen oder es auf eine einzige Seite sperren.
- **Deine Passwörter werden verschlüsselt gespeichert.** Deine Stream-Schlüssel, Plattform-Anmeldungen und ein OBS-Passwort, das du selbst eingibst, werden mit AES-256 auf deinem Computer aufbewahrt, hinter dem eigenen Schutz von Windows; auf einen anderen Computer kopiert, lassen sich die Dateien nicht öffnen. Liest das Programm das OBS-Passwort aus OBS, behält es keine Kopie; das Passwort bleibt in der eigenen Einstellungsdatei von OBS. Nichts davon wird je ans Handy gesendet.

### Wie wir geprüft haben

- **Sicherheitsprüfung:** Automatisierte Checks laufen gegen eine Kopie des Programms (wird schwache Verschlüsselung abgelehnt, kann ein nicht gekoppeltes Gerät hinein, kann ein Gerät ohne Berechtigung Einstellungen ändern, sind Passwörter auf der Festplatte lesbar). Letzter Lauf (16.12.2026): 489 bestanden, 0 fehlgeschlagen, 2 übersprungen. Ein Check, bei dem es nicht um Sicherheit geht (das Warnfenster „Programm konnte nicht starten“, das im Vordergrund bleibt), schlägt ab und zu fehl; er ist im Lauf davor fehlgeschlagen, und die Ursache ist noch nicht gefunden.
- **Angriffstest:** Szenarien, die sich wie jemand mit schlechten Absichten verhalten (den Code erraten, sich als anderes Gerät ausgeben, die eigene Berechtigung erhöhen). Letzter Lauf (16.12.2026): 58 Szenarien, alle 901 Checks bestanden, 0 fehlgeschlagen.
- **Getrennte Durchsicht:** Änderungen, die die Sicherheit berühren, werden von einer separaten KI-Sitzung, die sie nicht geschrieben hat, noch einmal gelesen und auf Lücken untersucht.
- Diese Werkzeuge werden zusammen mit dem Code veröffentlicht; du kannst sie auf deinem eigenen Computer ausführen und dasselbe Ergebnis sehen (`npm run guvenlik-denetim`, `npm run saldiri-denemesi`).

### Was wir nicht getan haben, und bekannte Lücken

- **Keine unabhängige Sicherheitsfirma hat dieses Programm geprüft.** Die obigen Checks haben wir selbst geschrieben und selbst ausgeführt.
- Twitch wurde mit einem echten Konto getestet (13.12.2026), aber nur wenig; auch die neuesten Funktionen wurden kaum mit echtem OBS und echten Handys getestet.
- Das Programm wurde nicht gegen einen echten Angreifer getestet; die Tests sind die Szenarien, die uns eingefallen sind.
- Manche Handy-Browser wählen 128-Bit- statt 256-Bit-Verschlüsselung; das Programm kann das im Moment nicht verhindern. 128 Bit ist heute üblich und nicht geknackt, aber unser Ziel war 256.
- Die Verbindung wurde auf einem iPhone nicht gemessen.
- Das Programm ist in Entwicklung (Beta). Probier es einmal aus, bevor du einen wichtigen Stream startest.

### Was du tun kannst

- Nutz das Programm in deinem eigenen Heimnetz; nutz es nicht in öffentlichen oder geteilten WLANs (Cafés, Wohnheime, Hotels).
- Gib volle Berechtigung nur deinem eigenen Gerät.
- Im Programm zeigt Panels → Geräte → Gekoppelte Geräte, ob die Verbindung verschlüsselt ist; der Button *Sicherheitsbericht* dort schreibt die Schutzmaßnahmen und die in diesem Moment durchgeführten Checks in eine Datei.
- Nutz keine Makros in Spielen oder Programmen, in denen sie dein Konto sperren lassen könnten. Was du mit dem Programm machst, liegt in deiner Verantwortung.

### Technische Details

- Es öffnet zwei Ports auf deinem PC: **8787** und **8788**. Die vom Installer hinzugefügte Windows-Firewallregel erlaubt sie nur in privaten (Heim-)Netzwerken. **Öffne keine Ports an deinem Router.**
- Für das Heimnetz wird ein Zertifikat erzeugt, das speziell für deinen PC gilt; es ist nur für Adressen im Heimnetz gültig.
- Die Einstellungen werden in `%APPDATA%\yongastream` gespeichert.
- Alle technischen Details (verwendete Verfahren, was wo gespeichert wird, Bedrohungsmodell): [SECURITY-DETAILS.md](SECURITY-DETAILS.md) (Englisch).

### Wenn du ein Problem findest

- **Wenn du eine Sicherheitslücke gefunden hast, poste sie bitte nicht öffentlich.** Melde sie zuerst privat: contact@yongasoft.com (Details: [SECURITY.md](SECURITY.md) (Englisch)). Die Korrektur wird bekannt gegeben, wenn sie veröffentlicht wird.
- Korrekturen kommen in die neueste Version; nutz immer die neueste Version.
- Eine Antwortzeit kann ich nicht versprechen; ich bin eine einzelne Person. Ich antworte so schnell ich kann.

## Fehlerberichte

- **Fehlerberichte sind willkommen:** Nutz die Seite [Issues](../../issues). *Was ich gemacht habe, was passiert ist* und die Ausgabe von **Protokoll kopieren** im Programm reichen. Bitte füge keine Stream-Schlüssel, Passwörter oder persönlichen Daten ein.
- **Code-Beiträge werden nicht angenommen** (der Grund steht oben). Pull Requests werden geschlossen; Ideen sind als Issues willkommen.

## Bekannte Grenzen

- Nur Windows.
- Wenn sich die Heimnetz-Adresse (IP) deines PCs ändert, musst du den QR-Code vielleicht noch einmal scannen. Gibst du dem PC in deinem Router eine feste IP, passiert das nicht.
- Nach einem Update aktualisieren sich die yongastream-Bildschirme in OBS beim ersten Speichern von selbst (sie sehen einen Moment lang leer aus). Aktualisiere nicht während eines Streams.
- Wenn der PC in den Ruhezustand geht, hört auch das Programm auf.

## Entwicklung (den Code selbst lesen oder bauen)

Der Code verwendet türkische Namen (Dateien, Variablen). Ordner:

- `sunucu/`: der Server auf deinem PC (OBS-Verbindung, Handy-Verbindung, Kopplung, Zertifikat, Rollen)
- `arayuz/`: Panel, Editor, Einstellungen; `arayuz/turkmorfizm/` ist die visuelle Engine, `arayuz/dil/` die Sprachdateien
- `mevcut/`: Stream-Bildschirme, die als Browserquellen zu OBS hinzugefügt werden
- `masaustu/`: das Windows-Programm (Electron)
- `araclar/`: Prüf- und Testwerkzeuge (Sicherheitsprüfung, Angriffstest, Netzwerkmessung, …)

Du brauchst [Node.js](https://nodejs.org) 22.12 oder neuer: `npm install`, dann `npm run program`.

In einer Kopie, die du selbst baust, zeigt Twitch „noch nicht bereit“ und YouTube „Demnächst“: Unsere App-Registrierungen liegen nicht im Repository. Um sie zu nutzen, registriere eine eigene App, leg ihre Datei in `sunucu/baglantilar/` ab und starte das Programm neu:

- **Twitch:** Registriere eine Anwendung in der [Twitch-Entwicklerkonsole](https://dev.twitch.tv/console/apps) und wähle **Public** als Client-Typ. Schreib `{"client_id": "…"}` in `twitch-kimlik.json`. Ein Client-Secret ist nicht nötig.
- **YouTube:** Erstelle ein Projekt in [Google Cloud](https://console.cloud.google.com), aktiviere die **YouTube Data API v3**, füll den OAuth-Zustimmungsbildschirm aus und füge dein Konto als Testnutzer hinzu. Erstelle dann einen OAuth-Client vom Typ **TVs und Geräte mit begrenzter Eingabe**, lad seine JSON-Datei herunter und speichere sie als `youtube-kimlik.json`.

Gib diese beiden Dateien nicht weiter und füge sie keinem Repository hinzu. `npm run paketle` legt die YouTube-Datei nicht ins Paket.

## Lizenz

**Jeder kann den Code lesen; kommerzielle Nutzung und Verkauf sind nicht erlaubt.** [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) plus die YongaSoft Additional Terms. Vollständiger Text: [LICENSE](LICENSE) (Englisch). Das ist keine „Open-Source“-Lizenz im üblichen Sinn: Die Rechte sind wie unten beschrieben begrenzt.

- Du darfst den Code lesen, herunterladen, ausführen und für dich selbst ändern.
- Du darfst ihn für deine eigenen Streams nutzen, auch wenn dein Kanal Geld verdient.
- Du darfst ihn nicht verkaufen oder vermieten und nicht in ein kostenpflichtiges Produkt oder einen kostenpflichtigen Dienst einbauen.
- Du darfst ihn kostenlos weitergeben, zusammen mit der gesamten LICENSE-Datei. Wenn du eine geänderte Version weitergibst: Gib auch ihren Quellcode kostenlos weiter, verwende einen anderen Namen, benutz weder das yongastream-Logo noch das Anwendungssymbol, und sag deutlich, dass es nicht die offizielle Version ist.
- Die Namen „yongastream“, „Yonga“ und „YongaSoft“ sowie das Logo dürfen ohne Erlaubnis nicht verwendet werden; ein wahrheitsgemäßer Hinweis wie „basiert auf yongastream“ ist in Ordnung.
- Für jede andere Nutzung: contact@yongasoft.com

Lizenzen von Drittanbietern: [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Dieses Programm steht in keiner Verbindung zu Kick, Twitch, YouTube, dem OBS-Projekt oder einem anderen Unternehmen und wird von keinem davon unterstützt; deren Namen erscheinen nur, um die Kompatibilität zu beschreiben.

## Haftungsausschluss

Das Programm wird so bereitgestellt, wie es ist. Die Buttons steuern deinen echten Stream; die Nutzung erfolgt auf eigene Gefahr.

---

Kontakt: contact@yongasoft.com · Inhaber: YongaSoft
