# Third-party licenses

yongastream is made by YongaSoft and is licensed under the terms in the `LICENSE` file. It also contains open-source components made by others. Each of them stays under its own license, listed below. None of these licenses is changed by the yongastream license.

The full license texts are at the end of this file ("License texts"). Packages that come with their own license file also keep it inside the package's folder (`resources/app.asar/node_modules/<package>/`; for koffi `resources/app.asar.unpacked/node_modules/koffi/`). The Electron and Chromium license files are in the installation folder (`LICENSE.electron.txt`, `LICENSES.chromium.html`).

## Runtime packages

| Package | Version | License | Copyright |
|---|---|---|---|
| @msgpack/msgpack | 2.8.0 | ISC | Copyright 2019 The MessagePack Community. |
| ansi-regex | 5.0.1 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| ansi-styles | 4.3.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| camelcase | 5.3.1 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| cliui | 6.0.0 | ISC | Copyright (c) 2015, Contributors |
| color-convert | 2.0.1 | MIT | Copyright (c) 2011-2016 Heather Arthur |
| color-name | 1.1.4 | MIT | Copyright (c) 2015 Dmitry Ivanov |
| crypto-js | 4.2.0 | MIT | Copyright (c) 2009-2013 Jeff Mott; Copyright (c) 2013-2016 Evan Vosberg |
| debug | 4.4.3 | MIT | Copyright (c) 2014-2017 TJ Holowaychuk; Copyright (c) 2018-2021 Josh Junon |
| decamelize | 1.2.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| dijkstrajs | 1.0.3 | MIT | Copyright (C) 2008 |
| emoji-regex | 8.0.0 | MIT | Copyright Mathias Bynens <https://mathiasbynens.be/> |
| eventemitter3 | 5.0.4 | MIT | Copyright (c) 2014 Arnout Kazemier |
| find-up | 4.1.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| get-caller-file | 2.0.5 | ISC | Copyright 2018 Stefan Penner |
| is-fullwidth-code-point | 3.0.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| isomorphic-ws | 5.0.0 | MIT | Copyright (c) 2018 Zejin Zhuang |
| koffi | 3.3.8 | MIT | Copyright (C) 2026 Niels Martignène |
| locate-path | 5.0.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| ms | 2.1.3 | MIT | Copyright (c) 2020 Vercel, Inc. |
| node-forge | 1.4.4 | BSD-3-Clause (chosen from BSD-3-Clause OR GPL-2.0) | Copyright (c) 2010, Digital Bazaar, Inc. |
| obs-websocket-js | 5.0.8 | MIT | Copyright (c) 2016 Brendan Hagan |
| p-limit | 2.3.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| p-locate | 4.1.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| p-try | 2.2.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| path-exists | 4.0.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| pngjs | 5.0.0 | MIT | pngjs2 original work Copyright (c) 2015 Luke Page & Original Contributors; pngjs derived work Copyright (c) 2012 Kuba Niegowski |
| qrcode | 1.5.4 | MIT | Copyright (c) 2012 Ryan Day |
| qrcode-terminal | 0.12.0 | Apache 2.0 | Copyright (c) 2009 Kazuhiko Arase |
| require-directory | 2.1.1 | MIT | Copyright (c) 2011 Troy Goode |
| require-main-filename | 2.0.0 | ISC | Copyright (c) 2016, Contributors |
| set-blocking | 2.0.0 | ISC | Copyright (c) 2016, Contributors |
| string-width | 4.2.3 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| strip-ansi | 6.0.1 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| type-fest | 3.13.1 | MIT (chosen from MIT OR CC0-1.0) | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| which-module | 2.0.1 | ISC | Copyright (c) 2016, Contributors |
| wrap-ansi | 6.2.0 | MIT | Copyright (c) Sindre Sorhus (sindresorhus.com) |
| ws | 8.23.1 | MIT | Copyright (c) 2011 Einar Otto Stangvik; Copyright (c) 2013 Arnout Kazemier and contributors |
| y18n | 4.0.3 | ISC | Copyright (c) 2015, Contributors |
| yargs | 15.4.1 | MIT | Copyright 2010 James Halliday; Modified work Copyright 2014 Contributors |
| yargs-parser | 18.1.3 | ISC | Copyright (c) 2016, Contributors |

The koffi package also contains `vendor/node-addon-api` (MIT, Copyright (c) 2017 Node.js API collaborators) and `vendor/node-api-headers` (MIT, Copyright (c) 2021 Node.js), and its Windows binary `@koromix/koffi-win32-x64` (MIT, covered by koffi's `LICENSE.txt`). koffi version: 3.3.8.

## Electron and Chromium

- Electron 45.3.0: MIT. Copyright (c) Electron contributors; Copyright (c) 2013-2020 GitHub Inc. Text: `LICENSE.electron.txt` in the installation folder.
- Chromium and its components: various open-source licenses, each listed with its full text in `LICENSES.chromium.html` in the installation folder.

## Icons

The line icons in `arayuz/turkmorfizm/simgeler.js` are stored as short drawing codes; no icon package is included. We compared every one of them with the official files of three open-source icon sets. Some are the same drawing as an icon in these sets, and some are close to one (the same picture with small changes in size, corners or proportions). To be on the safe side, the license of the set is given for both groups.

| Icon set | License | Copyright |
|---|---|---|
| Feather (https://github.com/feathericons/feather) | MIT | Copyright (c) 2013-2023 Cole Bemis |
| Lucide (https://github.com/lucide-icons/lucide) | ISC; icons that come from Feather: MIT | Copyright (c) 2026 Lucide Icons and Contributors; Copyright (c) 2013-present Cole Bemis (icons from Feather) |
| Tabler Icons (https://github.com/tabler/tabler-icons) | MIT | Copyright (c) 2020-2024 Paweł Kuna |

The name in our file comes first, the name in the icon set is in brackets.

Same drawing:

- Feather: geri (chevron-left), ileri and sayfa (chevron-right), arti (plus), eksi (minus), kapat (x), cerceve (layout), fold (columns). Lucide has the same drawings.
- Lucide: izgara (layout-grid).
- Tabler: kopyala (copy), saat (clock), yukari (arrow-up), asagi (arrow-down), duraklat (player-pause).

Close to:

- Feather: ayar (settings), yildiz (star), site (globe), kayit (disc), pencereBuyut and durdur (square), kur (download), yukle (upload), yapistir (clipboard), tasima (move), canli (radio), nota (music), ekran (monitor), tamekran (maximize), sessiz (volume), ses and sesKapali (volume-2), kilit and kilitAcik (lock), kirp (crop), telefon and tablet (smartphone), cop (trash), kamera (video), yazi (type), tamam (check), rehber (help-circle).
- Lucide: tekrar and geri10 (rotate-ccw), dondur and ileri10 (rotate-cw), geriAl (undo-2), ileriAl (redo-2), tasi (grip-vertical), mikrofon and mikrofonKapali (mic), dosya (file), kalp (heart), dokunmatik (touchpad).
- Tabler: yakinlastir (zoom-in), uzaklastir (zoom-out), oynat (caret-right), klasor (folder), katman (stack-2), makas (scissors), tamekrancik (minimize), liste (list), filtre (filter), secim (crop-5-4).

For the other icons in that file we found no matching drawing in these sets.

## Fonts

yongastream does not ship font files. It uses the fonts that are already installed on your computer.

## License texts

Each text below applies to the packages and icon sets listed above under that license, together with their own copyright lines.

### MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

### ISC License

Permission to use, copy, modify, and/or distribute this software for any purpose
with or without fee is hereby granted, provided that the above copyright notice
and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES WITH
REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF MERCHANTABILITY AND
FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR ANY SPECIAL, DIRECT,
INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES WHATSOEVER RESULTING FROM LOSS
OF USE, DATA OR PROFITS, WHETHER IN AN ACTION OF CONTRACT, NEGLIGENCE OR OTHER
TORTIOUS ACTION, ARISING OUT OF OR IN CONNECTION WITH THE USE OR PERFORMANCE OF
THIS SOFTWARE.

### BSD 3-Clause License (node-forge)

New BSD License (3-clause)
Copyright (c) 2010, Digital Bazaar, Inc.
All rights reserved.

Redistribution and use in source and binary forms, with or without
modification, are permitted provided that the following conditions are met:
    * Redistributions of source code must retain the above copyright
      notice, this list of conditions and the following disclaimer.
    * Redistributions in binary form must reproduce the above copyright
      notice, this list of conditions and the following disclaimer in the
      documentation and/or other materials provided with the distribution.
    * Neither the name of Digital Bazaar, Inc. nor the
      names of its contributors may be used to endorse or promote products
      derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND
ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED
WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
DISCLAIMED. IN NO EVENT SHALL DIGITAL BAZAAR BE LIABLE FOR ANY
DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES
(INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES;
LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND
ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT
(INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS
SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.

### Apache License 2.0 (qrcode-terminal)

                                 Apache License
                           Version 2.0, January 2004
                        http://www.apache.org/licenses/

   TERMS AND CONDITIONS FOR USE, REPRODUCTION, AND DISTRIBUTION

   1. Definitions.

      "License" shall mean the terms and conditions for use, reproduction,
      and distribution as defined by Sections 1 through 9 of this document.

      "Licensor" shall mean the copyright owner or entity authorized by
      the copyright owner that is granting the License.

      "Legal Entity" shall mean the union of the acting entity and all
      other entities that control, are controlled by, or are under common
      control with that entity. For the purposes of this definition,
      "control" means (i) the power, direct or indirect, to cause the
      direction or management of such entity, whether by contract or
      otherwise, or (ii) ownership of fifty percent (50%) or more of the
      outstanding shares, or (iii) beneficial ownership of such entity.

      "You" (or "Your") shall mean an individual or Legal Entity
      exercising permissions granted by this License.

      "Source" form shall mean the preferred form for making modifications,
      including but not limited to software source code, documentation
      source, and configuration files.

      "Object" form shall mean any form resulting from mechanical
      transformation or translation of a Source form, including but
      not limited to compiled object code, generated documentation,
      and conversions to other media types.

      "Work" shall mean the work of authorship, whether in Source or
      Object form, made available under the License, as indicated by a
      copyright notice that is included in or attached to the work
      (an example is provided in the Appendix below).

      "Derivative Works" shall mean any work, whether in Source or Object
      form, that is based on (or derived from) the Work and for which the
      editorial revisions, annotations, elaborations, or other modifications
      represent, as a whole, an original work of authorship. For the purposes
      of this License, Derivative Works shall not include works that remain
      separable from, or merely link (or bind by name) to the interfaces of,
      the Work and Derivative Works thereof.

      "Contribution" shall mean any work of authorship, including
      the original version of the Work and any modifications or additions
      to that Work or Derivative Works thereof, that is intentionally
      submitted to Licensor for inclusion in the Work by the copyright owner
      or by an individual or Legal Entity authorized to submit on behalf of
      the copyright owner. For the purposes of this definition, "submitted"
      means any form of electronic, verbal, or written communication sent
      to the Licensor or its representatives, including but not limited to
      communication on electronic mailing lists, source code control systems,
      and issue tracking systems that are managed by, or on behalf of, the
      Licensor for the purpose of discussing and improving the Work, but
      excluding communication that is conspicuously marked or otherwise
      designated in writing by the copyright owner as "Not a Contribution."

      "Contributor" shall mean Licensor and any individual or Legal Entity
      on behalf of whom a Contribution has been received by Licensor and
      subsequently incorporated within the Work.

   2. Grant of Copyright License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      copyright license to reproduce, prepare Derivative Works of,
      publicly display, publicly perform, sublicense, and distribute the
      Work and such Derivative Works in Source or Object form.

   3. Grant of Patent License. Subject to the terms and conditions of
      this License, each Contributor hereby grants to You a perpetual,
      worldwide, non-exclusive, no-charge, royalty-free, irrevocable
      (except as stated in this section) patent license to make, have made,
      use, offer to sell, sell, import, and otherwise transfer the Work,
      where such license applies only to those patent claims licensable
      by such Contributor that are necessarily infringed by their
      Contribution(s) alone or by combination of their Contribution(s)
      with the Work to which such Contribution(s) was submitted. If You
      institute patent litigation against any entity (including a
      cross-claim or counterclaim in a lawsuit) alleging that the Work
      or a Contribution incorporated within the Work constitutes direct
      or contributory patent infringement, then any patent licenses
      granted to You under this License for that Work shall terminate
      as of the date such litigation is filed.

   4. Redistribution. You may reproduce and distribute copies of the
      Work or Derivative Works thereof in any medium, with or without
      modifications, and in Source or Object form, provided that You
      meet the following conditions:

      (a) You must give any other recipients of the Work or
          Derivative Works a copy of this License; and

      (b) You must cause any modified files to carry prominent notices
          stating that You changed the files; and

      (c) You must retain, in the Source form of any Derivative Works
          that You distribute, all copyright, patent, trademark, and
          attribution notices from the Source form of the Work,
          excluding those notices that do not pertain to any part of
          the Derivative Works; and

      (d) If the Work includes a "NOTICE" text file as part of its
          distribution, then any Derivative Works that You distribute must
          include a readable copy of the attribution notices contained
          within such NOTICE file, excluding those notices that do not
          pertain to any part of the Derivative Works, in at least one
          of the following places: within a NOTICE text file distributed
          as part of the Derivative Works; within the Source form or
          documentation, if provided along with the Derivative Works; or,
          within a display generated by the Derivative Works, if and
          wherever such third-party notices normally appear. The contents
          of the NOTICE file are for informational purposes only and
          do not modify the License. You may add Your own attribution
          notices within Derivative Works that You distribute, alongside
          or as an addendum to the NOTICE text from the Work, provided
          that such additional attribution notices cannot be construed
          as modifying the License.

      You may add Your own copyright statement to Your modifications and
      may provide additional or different license terms and conditions
      for use, reproduction, or distribution of Your modifications, or
      for any such Derivative Works as a whole, provided Your use,
      reproduction, and distribution of the Work otherwise complies with
      the conditions stated in this License.

   5. Submission of Contributions. Unless You explicitly state otherwise,
      any Contribution intentionally submitted for inclusion in the Work
      by You to the Licensor shall be under the terms and conditions of
      this License, without any additional terms or conditions.
      Notwithstanding the above, nothing herein shall supersede or modify
      the terms of any separate license agreement you may have executed
      with Licensor regarding such Contributions.

   6. Trademarks. This License does not grant permission to use the trade
      names, trademarks, service marks, or product names of the Licensor,
      except as required for reasonable and customary use in describing the
      origin of the Work and reproducing the content of the NOTICE file.

   7. Disclaimer of Warranty. Unless required by applicable law or
      agreed to in writing, Licensor provides the Work (and each
      Contributor provides its Contributions) on an "AS IS" BASIS,
      WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or
      implied, including, without limitation, any warranties or conditions
      of TITLE, NON-INFRINGEMENT, MERCHANTABILITY, or FITNESS FOR A
      PARTICULAR PURPOSE. You are solely responsible for determining the
      appropriateness of using or redistributing the Work and assume any
      risks associated with Your exercise of permissions under this License.

   8. Limitation of Liability. In no event and under no legal theory,
      whether in tort (including negligence), contract, or otherwise,
      unless required by applicable law (such as deliberate and grossly
      negligent acts) or agreed to in writing, shall any Contributor be
      liable to You for damages, including any direct, indirect, special,
      incidental, or consequential damages of any character arising as a
      result of this License or out of the use or inability to use the
      Work (including but not limited to damages for loss of goodwill,
      work stoppage, computer failure or malfunction, or any and all
      other commercial damages or losses), even if such Contributor
      has been advised of the possibility of such damages.

   9. Accepting Warranty or Additional Liability. While redistributing
      the Work or Derivative Works thereof, You may choose to offer,
      and charge a fee for, acceptance of support, warranty, indemnity,
      or other liability obligations and/or rights consistent with this
      License. However, in accepting such obligations, You may act only
      on Your own behalf and on Your sole responsibility, not on behalf
      of any other Contributor, and only if You agree to indemnify,
      defend, and hold each Contributor harmless for any liability
      incurred by, or claims asserted against, such Contributor by reason
      of your accepting any such warranty or additional liability.

   END OF TERMS AND CONDITIONS

   APPENDIX: How to apply the Apache License to your work.

      To apply the Apache License to your work, attach the following
      boilerplate notice, with the fields enclosed by brackets "[]"
      replaced with your own identifying information. (Don't include
      the brackets!)  The text should be enclosed in the appropriate
      comment syntax for the file format. We also recommend that a
      file or class name and description of purpose be included on the
      same "printed page" as the copyright notice for easier
      identification within third-party archives.

   Copyright [yyyy] [name of copyright owner]

   Licensed under the Apache License, Version 2.0 (the "License");
   you may not use this file except in compliance with the License.
   You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.

==============================================================
This product also include the following software:
==============================================================

 QRCode for JavaScript

 Copyright (c) 2009 Kazuhiko Arase

 URL: http://www.d-project.com/

 Licensed under the MIT license:
   http://www.opensource.org/licenses/mit-license.php

 The word "QR Code" is registered trademark of
 DENSO WAVE INCORPORATED
   http://www.denso-wave.com/qrcode/faqpatent-e.html

Located in ./vendor/QRCode
- project has been modified to work in Node and some refactoring was done for code cleanup
