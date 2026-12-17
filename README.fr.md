<p align="center">
  <a href="README.md"><img src="logo/dugme-en.svg" alt="English" height="28"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr.svg" alt="Türkçe" height="28"></a>
  <a href="README.de.md"><img src="logo/dugme-de.svg" alt="Deutsch" height="28"></a>
  <a href="README.es.md"><img src="logo/dugme-es.svg" alt="Español" height="28"></a>
  <a href="README.fr.md"><img src="logo/dugme-fr-secili.svg" alt="Français" height="28"></a>
  <a href="README.pt-br.md"><img src="logo/dugme-pt-br.svg" alt="Português" height="28"></a>
  <a href="README.ru.md"><img src="logo/dugme-ru.svg" alt="Русский" height="28"></a>
  <a href="README.id.md"><img src="logo/dugme-id.svg" alt="Indonesia" height="28"></a>
  <a href="README.ja.md"><img src="logo/dugme-ja.svg" alt="日本語" height="28"></a>
</p>

<p align="center">
  <img src="logo/yonga-logo.svg" alt="yongastream" width="120">
</p>

# yongastream

**Transforme votre téléphone ou votre tablette en télécommande pour votre PC.** Appuyez sur un bouton du téléphone : une macro se lance sur votre ordinateur, un programme s’ouvre, le volume change. Si vous streamez, connectez aussi OBS Studio : la scène change, le micro se coupe, l’écran de pause s’ouvre, la caméra passe en plein écran. Un streamer avec un seul écran peut tout piloter depuis le téléphone sans quitter son jeu.

**OBS n’est pas obligatoire.** Les boutons, les macros, l’audio et le contrôle des fenêtres fonctionnent sans lui ; connecter OBS ajoute les fonctions de streaming.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/indir-fr.svg" alt="Télécharger pour Windows" height="64"></a>
</p>

<p align="center">
  <img src="logo/ekran/fr-phone.png" alt="Panneau de boutons sur un téléphone" width="190">
  <img src="logo/ekran/fr-pc.png" alt="Les panneaux sur le PC" width="640">
</p>

- **Pas de compte yongastream, pas de cloud.** Vos données restent sur votre propre ordinateur, et le téléphone se connecte par le Wi-Fi de votre maison. Internet ne sert que pour les fonctions que vous activez : un compte Twitch, Multistream, les liens ; une fois par jour, le programme vérifie aussi s’il existe une nouvelle version, ce que vous pouvez désactiver ([toutes les connexions](PRIVACY.md) (en anglais)).
- **Rien à installer sur le téléphone.** Il s’ouvre dans le navigateur du téléphone ; vous pouvez l’ajouter à l’écran d’accueil.
- **Pas d’émulation de touches :** les commandes OBS passent par la fonction WebSocket d’OBS elle-même, donc ça marche pendant qu’un jeu est au premier plan.
- **Tout le monde peut lire le code.** Vous (ou quelqu’un en qui vous avez confiance) pouvez vérifier ce qu’il fait. Licence plus bas.

> **État : première bêta ouverte.** Elle a été peu testée avec de vraies configurations OBS, de vrais téléphones et de vrais comptes. Essayez-la une fois avant un stream important. **Nous attendons vos retours :** [Issues](../../issues) ou contact@yongasoft.com. **Windows uniquement** pour l’instant.

| Langue | Traduction |
|---|---|
| **Turc** | Langue d’origine |
| Toutes les autres | Traduction par IA |

---

## Ce qu’il sait faire

- **Panneau de boutons :** changer de scène, couper/réactiver le micro, afficher/masquer des sources, activer des filtres, choisir une transition, démarrer/arrêter le stream, l’enregistrement, le replay, la caméra virtuelle, le mode studio, la capture d’écran. Les boutons importants peuvent se « maintenir pour appuyer » ou avoir un compte à rebours.
- **Mode pause et caméra en plein écran :** un seul bouton pour la scène de pause avec les micros coupés ; la caméra passe en plein écran avec un fondu doux.
- **Écrans de stream :** écrans « bientôt en direct », de pause et de courte pause (compte à rebours, son de cloche), bannière de réseaux sociaux. Ils s’ajoutent à OBS en un clic et se mettent à jour en direct. Ils arrivent avec un design prêt ; vous pouvez le remplacer par votre propre image.
- **Compte Twitch (facultatif ; les comptes YouTube arrivent bientôt) :** le chat sur votre téléphone et votre ordinateur ; les follows, les abonnements, les bits et les raids ; le nombre de spectateurs ; un aperçu de votre propre stream. Le programme ne fait que lire, il n’écrit jamais dans votre chat. Testé avec un vrai compte (13.12.2026), mais seulement un peu pour l’instant.
- **Alertes à l’écran :** un court écran avec une image, le nom et un son quand quelqu’un vous suit, s’abonne, offre un abonnement, envoie des bits ou fait un raid. Les adresses internet dans les messages des spectateurs sont filtrées ; vous pouvez ajouter des mots à masquer.
- **Commandes du chat (expérimental) :** un spectateur tape `!nom` et une macro que vous avez choisie se lance ; vous décidez qui peut l’utiliser et à quelle fréquence. Peu testé sur un vrai stream pour l’instant ; si vous l’essayez, dites-le-nous.
- **Multistream (expérimental) :** envoie le stream unique d’OBS vers plusieurs plateformes sans le réencoder. Chaque plateforme a ses propres règles sur le streaming ailleurs en même temps ; vérifiez-les avant de l’activer.
- **Bannières d’info, barres de progression, compteurs et listes** à l’écran, pilotés depuis le téléphone.
- **Photo et clip :** un bouton prend une photo ou un clip du moment du stream.
- **Marqueurs de montage :** pendant l’enregistrement, posez des marqueurs comme « couper ici » ou « corriger le son » ; ils sont enregistrés à côté de l’enregistrement dans un fichier que votre logiciel de montage peut aussi ouvrir (Premiere et Final Cut).
- **Effets sonores :** jouez des sons comme des applaudissements, une cloche ou un klaxon avec un bouton.
- **Macros (Windows) :** raccourcis clavier, macros en plusieurs étapes, touches multimédia, ouvrir un programme/fichier/dossier/site, textes prêts à l’emploi ; volume du PC et du micro, changement de sortie audio, volume par programme ; roues et curseurs ; boutons qui changent tout seuls selon le programme au premier plan.
- **Pavé tactile, clavier et fenêtres :** utilisez le téléphone comme pavé tactile ou clavier, voyez les programmes ouverts et amenez-les au premier plan.
- **Automatisations :** une liste d’étapes qui s’exécutent dans l’ordre, depuis un bouton ou toutes seules quand quelque chose se produit.
- **OBS depuis le téléphone :** contenu des scènes, ajout de sources et modification de leurs réglages, volume, périphérique audio, filtres (maintenez un bouton 1 seconde). Nouvelles scènes à partir d’une disposition prête ; un mixeur audio pour OBS et Voicemeeter.
- **Indicateurs :** santé du stream (débit, images perdues), PC (CPU, FPS, disque), horloge, minuteur de pause.
- **Plusieurs appareils :** téléphone, tablette et PC se connectent en même temps et affichent tous le même état. Chaque appareil peut avoir sa propre disposition et ses propres pages, et un rôle (déclenchement seulement, page verrouillée, …).
- **Panneaux (sur le PC) :** faites glisser, redimensionnez, colorez et mettez des icônes sur les boutons dans un cadre qui a la taille exacte de chaque appareil.

## Ce que fait chaque page

Le menu de gauche du programme compte **5 rubriques et 22 pages**. Les icônes sont les mêmes que dans le programme.

| Rubrique | Pages qu’elle contient |
|---|---|
| <img src="logo/menu/canli.svg" alt="" width="28"> **Stream** | 1. OBS · 2. Mixeur · 3. Chat · 4. Écrans · 5. Indicateurs · 6. Plateformes · 7. Commandes du chat |
| <img src="logo/menu/birlestir.svg" alt="" width="28"> **Fonctions** | 1. Macros · 2. Programmes · 3. Effets sonores · 4. Automatisations |
| <img src="logo/menu/kartlar.svg" alt="" width="28"> **Bibliothèque** | 1. Mes propres boutons · 2. Catégories · 3. Modèles de boutons · 4. Boutons prêts |
| <img src="logo/menu/tablet.svg" alt="" width="28"> **Panneaux** | 1. Panneaux · 2. Page selon le programme · 3. Appareils |
| <img src="logo/menu/ayar.svg" alt="" width="28"> **Paramètres** | 1. Général · 2. Connexions · 3. Guide · 4. Débogage |

### <img src="logo/menu/canli.svg" alt="" width="24"> Stream

C’est ici que vous menez votre direct.

| | Page | Ce que vous faites ici |
|---|---|---|
| <img src="logo/menu/katman.svg" alt="" width="28"> | **1. OBS** | Changer de scène ; ajouter, masquer et réordonner les sources. Créer une nouvelle scène à partir d’une disposition prête. |
| <img src="logo/menu/mikser.svg" alt="" width="28"> | **2. Mixeur** | Voir l’audio d’OBS en direct, le baisser ou le couper. Si Voicemeeter est installé, vous le contrôlez aussi ici. |
| <img src="logo/menu/sohbet.svg" alt="" width="28"> | **3. Chat** | Lire le chat de votre stream. Affiché tant que votre compte Twitch est connecté. |
| <img src="logo/menu/ekran.svg" alt="" width="28"> | **4. Écrans** | Préparer les écrans « bientôt en direct », de pause et de courte pause, la bannière sociale et le texte défilant, et les envoyer à OBS. |
| <img src="logo/menu/seviye.svg" alt="" width="28"> | **5. Indicateurs** | Configurer les compteurs, listes, bannières d’info et barres de progression affichés à l’écran. |
| <img src="logo/menu/site.svg" alt="" width="28"> | **6. Plateformes** | Connecter votre compte Twitch, configurer les alertes de follow et d’abonnement, activer Multistream. |
| <img src="logo/menu/fotograf.svg" alt="" width="28"> | **7. Commandes du chat** (expérimental) | Choisir ce qui se passe quand un spectateur tape une commande comme `!photo`. |

### <img src="logo/menu/birlestir.svg" alt="" width="24"> Fonctions

C’est ici que vous préparez ce que feront vos boutons.

| | Page | Ce que vous faites ici |
|---|---|---|
| <img src="logo/menu/birlestir.svg" alt="" width="28"> | **1. Macros** | Construire une action à partir d’étapes : touches, ouverture d’un programme, son, texte. Les roues et les curseurs sont ici aussi. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Programmes** | Ajouter un programme, transformer ses raccourcis en boutons, configurer une roue rien que pour lui. |
| <img src="logo/menu/nota.svg" alt="" width="28"> | **3. Effets sonores** | Jouer des sons comme des applaudissements, une cloche ou un klaxon avec un bouton. |
| <img src="logo/menu/degnek.svg" alt="" width="28"> | **4. Automatisations** | Mettre plusieurs actions dans l’ordre ; elles se lancent depuis un bouton ou toutes seules quand quelque chose se produit. |

### <img src="logo/menu/kartlar.svg" alt="" width="24"> Bibliothèque

C’est ici que vous rangez vos boutons.

| | Page | Ce que vous faites ici |
|---|---|---|
| <img src="logo/menu/yildiz.svg" alt="" width="28"> | **1. Mes propres boutons** | Enregistrer un bouton que vous avez fait et le réutiliser sur un autre panneau. |
| <img src="logo/menu/klasor.svg" alt="" width="28"> | **2. Catégories** | Ranger vos boutons en groupes. |
| <img src="logo/menu/kopyala.svg" alt="" width="28"> | **3. Modèles de boutons** | Enregistrer un look de bouton que vous aimez. |
| <img src="logo/menu/katman.svg" alt="" width="28"> | **4. Boutons prêts** | Transformer tout ce qu’il y a dans OBS en boutons d’une seule pression. |

### <img src="logo/menu/tablet.svg" alt="" width="24"> Panneaux

C’est ici que vous décidez de ce que votre téléphone affiche.

| | Page | Ce que vous faites ici |
|---|---|---|
| <img src="logo/menu/tablet.svg" alt="" width="28"> | **1. Panneaux** | Faire glisser des boutons dans un cadre à la taille de votre téléphone, les arranger et les envoyer au téléphone. |
| <img src="logo/menu/gecis.svg" alt="" width="28"> | **2. Page selon le programme** | Changer la page du téléphone selon le programme au premier plan sur le PC. |
| <img src="logo/menu/telefon.svg" alt="" width="28"> | **3. Appareils** | Connecter un téléphone avec un QR code, choisir ses autorisations et ce qu’il affiche. |

### <img src="logo/menu/ayar.svg" alt="" width="24"> Paramètres

Les réglages du programme lui-même.

| | Page | Ce que vous faites ici |
|---|---|---|
| <img src="logo/menu/ayar.svg" alt="" width="28"> | **1. Général** | Connexion à OBS, apparence, langue, sauvegarde, réinitialisation, Robot de test et Signaler un problème. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Connexions** | L’endroit pour les services autres que les comptes de plateforme ; vide dans cette version. |
| <img src="logo/menu/rehber.svg" alt="" width="28"> | **3. Guide** | Trouver une explication et une démonstration pas à pas de chaque fonction. |
| <img src="logo/menu/bocek.svg" alt="" width="28"> | **4. Débogage** | Voir les dernières commandes, les erreurs et les performances du stream. |

<img src="logo/menu/zil.svg" alt="" width="24"> La **cloche** en bas du menu affiche les notifications et l’annonce d’une nouvelle version.

### Ce qu’il ne fait pas

- Il n’écrit pas dans votre chat et ne publie rien depuis votre compte ; il ne fait que lire.
- Il ne vous oblige pas à installer une appli sur le téléphone ni à vous inscrire quelque part.
- Il ne nous envoie pas vos données.
- Il ne se met pas à jour tout seul ; il vous annonce une nouvelle version et c’est vous qui l’installez.
- Pour l’instant, le chat et les alertes fonctionnent **seulement avec Twitch**. Les comptes YouTube arrivent bientôt ; Kick est prévu, mais pas encore disponible.
- Il n’est pas fait pour être utilisé par internet, en dehors de votre réseau domestique.

## Comment l’utiliser sur le téléphone

Sur le téléphone, tout l’écran est pour vos boutons ; aucun menu ne prend de place. Vous accédez à tout depuis la **fine barre tout en bas**.

### 1. La fine barre du bas

<table><tr><td width="400"><img src="logo/ekran/fr-tel-cubuk.png" alt="La barre en bas de l’écran, agrandie" width="380"></td><td>

Elle a trois parties :

- **(1) Gauche :** touchez pour aller au **panneau précédent**.
- **(2) Milieu :** touchez pour ouvrir le **Centre des panneaux**.
- **(3) Droite :** touchez pour aller au **panneau suivant**.

La couleur des parties gauche et droite est celle du panneau où vous allez aller. Le petit trait au milieu indique OBS : vert signifie connecté, rouge signifie non connecté.

Vous pouvez aussi changer de panneau sans toucher la barre, en faisant glisser l’écran vers la gauche ou la droite.

</td></tr></table>

### 2. Centre des panneaux

C’est le menu principal du programme sur le téléphone. **Pour l’ouvrir, touchez une fois le milieu de la barre.**

<table><tr><td width="290"><img src="logo/ekran/fr-tel-merkez.png" alt="Centre des panneaux" width="270"></td><td>

- **(1) Panneaux :** toutes vos pages de boutons sont ici. Touchez-en une pour l’ouvrir. Maintenez et faites glisser pour changer leur ordre.
- **(2) Panneaux récents :** montre vos panneaux en petites images (voir 4).
- **(3) Sections :**
  - **Macro :** vos boutons de macro
  - **Écrans :** les écrans de début et de pause que vous montrez pendant le stream
  - **OBS :** vos scènes et ce qu’elles contiennent
  - **Mixeur :** les niveaux de volume
  - **Paramètres :** les réglages du programme et de ce téléphone
  - **Chat :** affiché ici si votre compte de streaming est connecté
- **(4) Actualiser :** recharge la page si quelque chose se bloque à l’écran.

**Pour le fermer,** tirez-le vers le bas, touchez une zone vide ou appuyez sur le bouton retour du téléphone. Le bouton retour vous ramène aussi d’une section à vos boutons.

</td></tr></table>

### 3. Si vous avez beaucoup de panneaux : maintenir et glisser

<table><tr><td width="290"><img src="logo/ekran/fr-tel-cubuk-tut.png" alt="Maintenir le milieu de la barre et glisser" width="270"></td><td>

1. **Maintenez le milieu** de la barre. Les couleurs de vos panneaux s’alignent dans la barre **(2)**.
2. Sans lever le doigt, **glissez vers la gauche ou la droite**. Une petite image et le nom du panneau sélectionné apparaissent au-dessus de votre doigt **(1)**.
3. **Relâchez** sur celui que vous voulez ; ce panneau s’ouvre.

</td></tr></table>

### 4. Panneaux récents

<table><tr><td width="290"><img src="logo/ekran/fr-tel-son-paneller.png" alt="Panneaux récents" width="270"></td><td>

Ça fonctionne comme l’écran des « applis récentes » de votre téléphone. Centre des panneaux → **Panneaux récents**.

- **Touchez** une carte **(1) :** vous allez à ce panneau.
- **Lancez** une carte **vers le haut :** le panneau est masqué sur ce téléphone. Il n’est pas supprimé ; ramenez-le avec **Annuler** en bas ou depuis le Centre des panneaux.

</td></tr></table>

### 5. Boutons : toucher ou maintenir

<table><tr><td width="290"><img src="logo/ekran/fr-tel-dugme.png" alt="Boutons avec un engrenage dans le coin" width="270"></td><td width="290"><img src="logo/ekran/fr-tel-dugme-ayar.png" alt="Les réglages qui s’ouvrent quand vous maintenez le bouton du micro" width="270"></td></tr></table>

- **Toucher :** le bouton fait son travail. Touchez le micro et il se coupe ; touchez encore et il est rétabli.
- **Maintenez 1 seconde un bouton avec un petit engrenage dans le coin (1) :** ses réglages s’ouvrent (image de droite). Changez le volume et appuyez sur **Confirmer et envoyer**.
- **Un bouton marqué « TENIR »** est protégé contre les appuis accidentels ; il faut le maintenir pour qu’il fonctionne.

Ce que le téléphone affiche dépend des autorisations que vous avez données à cet appareil sur le PC. Tout est pareil sur une tablette, l’écran est simplement plus large.

## Configuration requise

- Windows 10 ou 11
- PC et téléphone sur le **même Wi-Fi domestique** ; sous Windows, le profil réseau doit être « Privé ».
- Facultatif, pour les fonctions de streaming : OBS Studio 30 ou plus récent (la fonction WebSocket est intégrée)
- **Le programme fonctionne aussi sans internet.** Les boutons, les macros, le son et le contrôle d’OBS passent par votre Wi-Fi domestique. **À quoi sert internet ?** À se connecter aux plateformes de streaming (stream, chat, alertes), aux boutons qui ouvrent des sites web et à l’annonce d’une nouvelle version. Pour l’instant, le chat et les alertes n’existent que pour Twitch ; YouTube arrive bientôt, Kick est prévu.

Le panneau s’ouvre dans le navigateur des autres appareils du même réseau. Pour que les boutons fonctionnent, un certificat est installé une fois sur l’appareil :

| Appareil | Certificat | Ajouter à l’écran d’accueil | Testé |
|---|---|---|---|
| Téléphone / tablette Android | À installer une fois | Oui | Oui |
| iPhone / iPad | À installer une fois | Oui | Pas encore ; si vous l’essayez, dites-le-nous |
| Mac ou autre ordinateur | À installer une fois | Pas nécessaire | Pas encore ; si vous l’essayez, dites-le-nous |

## Installation

1. **Téléchargez-le uniquement depuis cette page.** Récupérez le plus récent `yongastream-kurulum-x.y.z.exe` sur la [page de la dernière version](https://github.com/yongasoft/yongastream/releases/latest) et lancez-le.
2. **Windows peut afficher « Windows a protégé votre PC / Éditeur inconnu ».** Le programme n’est pas encore signé (la signature est une démarche payante à part). Choisissez **Informations complémentaires → Exécuter quand même**.
   - Si vous ne lui faites pas confiance, vous pouvez lire le code et le compiler vous-même (voir « Développement »). La page de la version indique la somme de contrôle (SHA-256) du fichier et le commit à partir duquel il a été construit.
3. La première page de l’installateur explique ce que le programme fait et ne fait pas. Lisez-la, s’il vous plaît.

## Première utilisation

1. **Connectez le téléphone :** scannez le QR code sous Panneaux → Appareils avec la caméra du téléphone. Ensuite, **installez une fois un certificat de sécurité sur le téléphone** (les étapes sont à l’écran). Vous pouvez alors utiliser le panneau dans le navigateur ou depuis l’écran d’accueil. **Sans le certificat, le panneau affiche seulement l’état et les boutons ne fonctionnent pas ;** la raison est expliquée plus bas, dans la partie sur ce qui vous protège. Si vous avez d’abord choisi de continuer sans chiffrement : installez le certificat, retirez l’accès du téléphone sous Panneaux → Appareils et associez-le de nouveau.
2. **Si vous utilisez OBS, connectez-le (facultatif) :** fermez OBS et appuyez sur *Connecter OBS* au premier démarrage ou dans Paramètres → Général. Le programme écrit dans le fichier de réglages WebSocket d’OBS : il active WebSocket et, s’il n’y a pas de mot de passe, en met un aléatoire (un mot de passe existant n’est pas touché) ; puis il ouvre OBS et se connecte. Pour le faire vous-même : OBS → Outils → Paramètres du serveur WebSocket → *Activer le serveur WebSocket*. Vous n’avez pas besoin de copier le mot de passe : yongastream le lit dans les réglages d’OBS.
3. **Créez les boutons OBS :** sous Bibliothèque → Boutons prêts, *Importer d’OBS* transforme tout ce qu’il y a dans OBS en boutons prêts.

4. **Si vous voulez le chat et les alertes, connectez votre compte (facultatif) :** Stream → Plateformes → *Connecter le compte*. Vous vous connectez sur la page de la plateforme elle-même ; votre mot de passe n’arrive jamais au programme. **Les comptes YouTube ne peuvent pas être connectés dans cette version ; c’est pour bientôt** (la ligne indique *Bientôt*). Vous pouvez quand même envoyer votre stream vers YouTube avec Multistream.

### Utiliser un autre ordinateur comme panneau

Vous pouvez aussi transformer un ordinateur portable inutilisé en panneau ; rien n’y est installé, un navigateur suffit. Pour l’instant, il faut quelques étapes de plus qu’avec un téléphone ; nous prévoyons de simplifier cela plus tard. Cela n’a pas encore été testé sur un vrai deuxième ordinateur ; si vous essayez, écrivez-nous.

1. Les deux ordinateurs doivent être sur le même réseau domestique. Trouvez l’adresse IP **de l’ordinateur où yongastream est installé**. Une seule de ces méthodes suffit :
   - **Avec le téléphone (le plus simple) :** scannez avec le téléphone le QR code sous Panneaux → Appareils. Regardez l’adresse en haut de la page qui s’ouvre : les chiffres avec des points placés avant les deux-points (`:`) sont l’adresse IP. Vous n’avez rien d’autre à faire sur le téléphone.
   - **Dans les paramètres de Windows :** Paramètres → Réseau et Internet → Wi-Fi (ou Ethernet avec un câble) → propriétés de votre connexion → *Adresse IPv4*.
   - **Avec une commande :** tapez `cmd` dans le menu Démarrer, appuyez sur Entrée, puis tapez `ipconfig` dans la fenêtre qui s’ouvre. Regardez la ligne *Adresse IPv4*.

   Sur un réseau domestique, l’adresse commence le plus souvent par `192.168.`. S’il y en a plusieurs, prenez celle sous Wi-Fi ou Ethernet, pas celle d’un VPN. L’adresse peut changer avec le temps ; si la connexion ne se fait plus, vérifiez-la de nouveau.

2. Dans le navigateur de l’autre ordinateur, saisissez cette adresse avec votre propre adresse IP : `http://ADRESSE-IP:8787/kurulum.html`
3. Installez le certificat une fois en suivant les étapes de la page qui s’ouvre (elles sont distinctes pour Windows et Mac). Sans lui, les boutons ne fonctionnent pas.
4. Quand le panneau s’ouvre, saisissez le code de 8 lettres affiché sous Panneaux → Appareils sur l’ordinateur où yongastream est installé, puis autorisez-y la connexion.
5. **Vous êtes connecté.** Le panneau fonctionne comme sur un téléphone : vous cliquez sur un bouton et l’action se fait sur l’ordinateur où yongastream est installé. Sur cet ordinateur, vous choisissez les boutons affichés sous Panneaux → Panneaux. Ajoutez la page aux favoris du navigateur ; la prochaine fois, il suffit de l’ouvrir, sans refaire ces étapes.

Plus d’aide est intégrée au programme : **Paramètres → Guide**.

<p align="center">
  <img src="logo/ekran/fr-guide.png" alt="Guide" width="640">
</p>

## Sécurité et transparence

Ce programme construit un pont entre votre téléphone et votre ordinateur. Avant de faire confiance à un programme de ce genre, vous avez le droit de savoir ce qu’il fait. Ci-dessous, nous avons écrit tel quel ce que nous faisons, ce que nous ne faisons pas et ce que nous ne savons pas.

### Comment ce programme a été écrit

Je ne suis pas développeur. L’idée, la conception et le fonctionnement du programme sont de moi ; tout le code a été écrit par Claude Code, un outil d’IA. Mon travail a été de décider quoi construire, de me renseigner sur les normes de sécurité et de demander qu’elles soient appliquées, et de tester le résultat.

Toute l’histoire, racontée un peu moins sérieusement : [Comment ce programme est né](WHY.fr.md).

Ce qui a été fait pour la sécurité : quand vous ouvrez l’appli depuis le raccourci de l’écran d’accueil, la connexion entre votre téléphone et votre ordinateur est chiffrée, un appareil connecté sans chiffrement peut seulement regarder, seuls les appareils que vous approuvez peuvent se connecter, les boutons et les macros n’ont pas de ligne de commande libre, et le programme passe des contrôles de sécurité automatiques.

Pourtant, aucun programme n’est sûr à 100 %, et je ne peux pas garantir que celui-ci le soit. C’est pourquoi tout le monde peut lire le code et le vérifier. Si vous trouvez un problème, écrivez à contact@yongasoft.com ; je le corrigerai aussi vite que possible et je publierai la correction dans une nouvelle version.

Je n’accepte pas de modifications de code venant de l’extérieur. La raison est la sécurité : je ne veux pas d’un montage où je ne peux pas être sûr de qui a ajouté quoi au code.

### Où sont vos données

- **Vos réglages et vos connexions restent sur votre propre ordinateur.** Il n’y a pas de compte yongastream. Aucune donnée ne nous parvient ; pas de suivi, pas de statistiques, pas de publicité.
- **Sans compte connecté, le programme n’a fait aucune connexion internet lors de notre mesure** (10.12.2026) : il a tourné 6 minutes dans une configuration de test et les connexions de tous ses processus ont été enregistrées ; toutes allaient vers cet ordinateur et le réseau domestique. La vérification quotidienne d’une nouvelle version a été ajoutée après. Les connexions avec un compte, Multistream ou un téléphone n’ont pas encore été mesurées. Vous pouvez refaire la même mesure vous-même : `npm run ag-olcumu`.
- **Ce qui utilise internet, c’est ce que vous activez :** un **compte Twitch** connecté (tant qu’il est connecté, le programme parle à Twitch), l’**aperçu du stream**, **Multistream** (votre stream part vers les adresses que vous avez saisies) et les liens, qui s’ouvrent dans votre propre navigateur. Le moteur sur lequel le programme est construit (Electron) fait aussi quelques actions de son côté.
- **La liste complète, avec la façon de désactiver chaque élément :** [PRIVACY.md](PRIVACY.md). Avis de nouvelle version : au plus une fois par jour, le programme demande à GitHub s’il existe une version plus récente. Rien sur vous n’est envoyé (GitHub voit votre adresse IP), rien n’est téléchargé ni installé, et vous pouvez le désactiver dans Paramètres → Général → À propos.
- Votre téléphone se connecte au programme par votre réseau domestique (Wi-Fi), pas par internet.

### Ce qui vous protège

- **Seuls les appareils que vous approuvez peuvent se connecter.** Vous associez un téléphone une seule fois, assis devant l’ordinateur ; le code d’association ne fonctionne qu’une fois.
- **Quand vous ouvrez l’appli depuis le raccourci de l’écran d’accueil, la connexion est chiffrée.** C’est aussi le cas dans le navigateur d’un téléphone qui a le certificat. Un appareil connecté sans chiffrement peut seulement regarder, il ne peut rien faire. La connexion chiffrée utilise la version de chiffrement la plus récente (TLS 1.3) ; les plus anciennes sont refusées. L’échange de clés utilise une méthode conçue aussi pour résister aux futurs ordinateurs quantiques.
- **Pourquoi demandons-nous un certificat ?** Sans lui, le téléphone et l’ordinateur communiquent sans chiffrement sur votre réseau domestique. Une personne sur le même Wi-Fi pourrait lire ces échanges, copier l’identité de votre téléphone et appuyer sur les boutons à votre place : arrêter votre stream ou lancer une macro sur votre ordinateur. C’est pourquoi un téléphone sans certificat peut seulement regarder. Même dans ce cas, une personne sur le même réseau pourrait lire ce que le panneau affiche. Le certificat n’est valable qu’entre votre téléphone et cet ordinateur, sur des adresses du réseau domestique ; il n’affecte aucune autre connexion du téléphone et vous pouvez le supprimer quand vous voulez.
- **Les boutons et les macros ne font que les actions qui ont été définies.** Les macros n’ont pas de ligne de commande libre ; les chemins de programmes et de fichiers ne se définissent que sur l’ordinateur. **Attention :** utiliser le téléphone comme clavier ou pavé tactile revient à être assis devant l’ordinateur ; un téléphone dont le clavier est activé peut aussi lancer des programmes et des commandes. Le clavier est toujours activé pour les appareils Propriétaire, ne fonctionne sur un appareil Normal que si vous l’autorisez sur l’ordinateur, et ne fonctionne jamais sur un appareil Verrouillé. Le pavé tactile (souris) est aussi activé pour les appareils Normal ; mettez en Verrouillé un appareil auquel vous ne faites pas confiance : là, le pavé tactile ne fonctionne que si vous le mettez sur la page verrouillée de l’appareil. Ne donnez le rôle Propriétaire et l’autorisation du clavier qu’à vos propres appareils.
- **Chaque appareil a un niveau d’autorisation.** Vous pouvez laisser un appareil seulement appuyer sur des boutons, ou le verrouiller sur une seule page.
- **Vos mots de passe sont stockés chiffrés.** Vos clés de stream, vos connexions aux plateformes et un mot de passe OBS que vous saisissez vous-même sont conservés sur votre ordinateur avec AES-256, derrière la protection propre à Windows ; copiés sur un autre ordinateur, les fichiers ne peuvent pas être ouverts. Si le programme lit le mot de passe OBS depuis OBS, il n’en garde aucune copie ; le mot de passe reste dans le fichier de réglages d’OBS. Rien de tout cela n’est jamais envoyé au téléphone.

### Comment nous avons vérifié

- **Audit de sécurité :** des contrôles automatiques tournent sur une copie du programme (un chiffrement faible est-il refusé, un appareil non associé peut-il entrer, un appareil sans autorisation peut-il modifier les réglages, les mots de passe sont-ils lisibles sur le disque). Dernière exécution (16.12.2026) : 489 réussis, 0 échoué, 2 ignorés. Un contrôle qui ne concerne pas la sécurité (la fenêtre d’avertissement « le programme n’a pas pu démarrer » qui reste au premier plan) échoue de temps en temps ; il a échoué lors de l’exécution précédente, et la cause n’est pas encore trouvée.
- **Test d’attaque :** des scénarios qui agissent comme quelqu’un de mal intentionné (deviner le code, se faire passer pour un autre appareil, augmenter ses propres autorisations). Dernière exécution (16.12.2026) : 58 scénarios, les 901 contrôles réussis, 0 échoué.
- **Relecture séparée :** les modifications qui touchent à la sécurité sont relues par une session d’IA distincte qui ne les a pas écrites, à la recherche de failles.
- Ces outils sont publiés avec le code ; vous pouvez les lancer sur votre propre ordinateur et voir le même résultat (`npm run guvenlik-denetim`, `npm run saldiri-denemesi`).

### Ce que nous n’avons pas fait, et les lacunes connues

- **Aucune société de sécurité indépendante n’a audité ce programme.** Nous avons écrit les contrôles ci-dessus et nous les avons lancés.
- Twitch a été testé avec un vrai compte (13.12.2026), mais seulement un peu ; les fonctions les plus récentes ont aussi été peu testées avec de vrais OBS et de vrais téléphones.
- Le programme n’a pas été testé face à un vrai attaquant ; les tests sont les scénarios que nous avons pu imaginer.
- Certains navigateurs de téléphone choisissent un chiffrement 128 bits plutôt que 256 bits ; le programme ne peut pas l’empêcher pour le moment. Le 128 bits est courant aujourd’hui et n’est pas cassé, mais notre objectif était 256.
- La connexion n’a pas été mesurée sur un iPhone.
- Le programme est en développement (bêta). Essayez-le une fois avant un stream important.

### Ce que vous pouvez faire

- Utilisez le programme sur votre propre réseau domestique ; ne l’utilisez pas sur un Wi-Fi public ou partagé (cafés, résidences étudiantes, hôtels).
- Ne donnez les pleins pouvoirs qu’à votre propre appareil.
- Dans le programme, Panneaux → Appareils → Appareils associés montre si la connexion est chiffrée ; le bouton *Rapport de sécurité* qui s’y trouve écrit dans un fichier les protections et les contrôles effectués à ce moment-là.
- N’utilisez pas de macros dans des jeux ou des programmes où elles pourraient faire bannir votre compte. Ce que vous faites avec le programme est sous votre responsabilité.

### Détails techniques

- Il ouvre deux ports sur votre PC : **8787** et **8788**. La règle du pare-feu Windows ajoutée par l’installateur ne les autorise que sur les réseaux privés (domestiques). **N’ouvrez pas de ports sur votre routeur.**
- Un certificat propre à votre PC est généré pour le réseau domestique ; il n’est valable que pour les adresses du réseau domestique.
- Les réglages sont stockés dans `%APPDATA%\yongastream`.
- Tous les détails techniques (méthodes utilisées, ce qui est stocké où, modèle de menaces) : [SECURITY-DETAILS.md](SECURITY-DETAILS.md) (en anglais).

### Si vous trouvez un problème

- **Si vous avez trouvé une faille de sécurité, ne la publiez pas, s’il vous plaît.** Signalez-la d’abord en privé : contact@yongasoft.com (détails : [SECURITY.md](SECURITY.md) (en anglais)). La correction est annoncée quand elle sort.
- Les corrections vont dans la version la plus récente ; utilisez toujours la version la plus récente.
- Je ne peux pas promettre de délai de réponse ; je suis une seule personne. Je réponds aussi vite que possible.

## Rapports de bugs

- **Les rapports de bugs sont les bienvenus :** utilisez la page [Issues](../../issues). *Ce que j’ai fait, ce qui s’est passé* et la sortie de **Copier le journal** du programme suffisent. Ne collez pas de clés de stream, de mots de passe ni de données personnelles, s’il vous plaît.
- **Les contributions de code ne sont pas acceptées** (la raison est plus haut). Les pull requests seront fermées ; les idées sont les bienvenues sous forme d’issues.

## Limites connues

- Windows uniquement.
- Si l’adresse (IP) de votre PC sur le réseau domestique change, vous devrez peut-être scanner à nouveau le QR code. Donner une IP fixe au PC dans votre routeur évite ce problème.
- Après une mise à jour, les écrans yongastream dans OBS se rafraîchissent d’eux-mêmes au premier enregistrement (ils paraissent vides un instant). Ne faites pas de mise à jour pendant un stream.
- Si le PC se met en veille, le programme s’arrête aussi.

## Développement (lire ou compiler le code vous-même)

Le code utilise des noms turcs (fichiers, variables). Dossiers :

- `sunucu/` : le serveur sur votre PC (connexion à OBS, connexion au téléphone, association, certificat, rôles)
- `arayuz/` : panneau, éditeur, paramètres ; `arayuz/turkmorfizm/` est le moteur visuel, `arayuz/dil/` les fichiers de langue
- `mevcut/` : écrans de stream ajoutés à OBS comme sources navigateur
- `masaustu/` : le programme Windows (Electron)
- `araclar/` : outils d’audit et de test (audit de sécurité, test d’attaque, mesure réseau, …)

Il vous faut [Node.js](https://nodejs.org) 22.12 ou plus récent : `npm install`, puis `npm run program`.

Dans une copie que vous compilez vous-même, Twitch affiche « pas encore prêt » et YouTube « Bientôt » : nos enregistrements d’application ne sont pas dans le dépôt. Pour les utiliser, enregistrez votre propre application, mettez son fichier dans `sunucu/baglantilar/` et redémarrez le programme :

- **Twitch :** enregistrez une application dans la [console développeur Twitch](https://dev.twitch.tv/console/apps) et choisissez **Public** comme type de client. Écrivez `{"client_id": "…"}` dans `twitch-kimlik.json`. Aucun secret client n’est nécessaire.
- **YouTube :** créez un projet dans [Google Cloud](https://console.cloud.google.com), activez **YouTube Data API v3**, remplissez l’écran de consentement OAuth et ajoutez votre compte comme utilisateur test. Créez ensuite un client OAuth de type **TV et périphériques à entrée limitée**, téléchargez son fichier JSON et enregistrez-le sous le nom `youtube-kimlik.json`.

Ne partagez pas ces deux fichiers et ne les ajoutez pas à un dépôt. `npm run paketle` ne met pas le fichier YouTube dans le paquet.

## Licence

**Tout le monde peut lire le code ; l’usage commercial et la vente ne sont pas autorisés.** [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) plus les Conditions supplémentaires de YongaSoft. Texte complet : [LICENSE](LICENSE) (en anglais). Ce n’est pas une licence « open source » au sens habituel : les droits sont limités comme ci-dessous.

- Vous pouvez lire, télécharger, lancer et modifier le code pour vous.
- Vous pouvez l’utiliser pour vos propres streams, même si votre chaîne rapporte de l’argent.
- Vous ne pouvez pas le vendre ni le louer, ni l’intégrer à un produit ou un service payant.
- Vous pouvez le partager gratuitement, avec le fichier LICENSE complet. Si vous partagez une version modifiée : donnez aussi son code source, gratuitement, utilisez un autre nom, n’utilisez pas le logo yongastream ni l’icône de l’application, et dites clairement que ce n’est pas la version officielle.
- Les noms « yongastream », « Yonga » et « YongaSoft » et le logo ne peuvent pas être utilisés sans autorisation ; une mention honnête comme « basé sur yongastream » est possible.
- Pour tout autre usage : contact@yongasoft.com

Licences tierces : [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Ce programme n’est ni affilié à Kick, Twitch, YouTube, le projet OBS ou toute autre société, ni approuvé par eux ; leurs noms n’apparaissent que pour décrire la compatibilité.

## Avertissement

Le programme est fourni tel quel. Les boutons contrôlent votre vrai stream ; l’utilisation est à vos propres risques.

---

Contact : contact@yongasoft.com · Propriétaire : YongaSoft
