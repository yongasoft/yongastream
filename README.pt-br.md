<p align="center">
  <a href="README.md"><img src="logo/dugme-en.svg" alt="English" height="28"></a>
  <a href="README.tr.md"><img src="logo/dugme-tr.svg" alt="Türkçe" height="28"></a>
  <a href="README.de.md"><img src="logo/dugme-de.svg" alt="Deutsch" height="28"></a>
  <a href="README.es.md"><img src="logo/dugme-es.svg" alt="Español" height="28"></a>
  <a href="README.fr.md"><img src="logo/dugme-fr.svg" alt="Français" height="28"></a>
  <a href="README.pt-br.md"><img src="logo/dugme-pt-br-secili.svg" alt="Português" height="28"></a>
  <a href="README.ru.md"><img src="logo/dugme-ru.svg" alt="Русский" height="28"></a>
  <a href="README.id.md"><img src="logo/dugme-id.svg" alt="Indonesia" height="28"></a>
  <a href="README.ja.md"><img src="logo/dugme-ja.svg" alt="日本語" height="28"></a>
</p>

<p align="center">
  <img src="logo/yonga-logo.svg" alt="yongastream" width="120">
</p>

# yongastream

**Transforma seu celular ou tablet em um controle remoto para o seu PC.** Aperte um botão no celular: uma macro roda no computador, um programa abre, o volume muda. Se você faz transmissões ao vivo, conecte também o OBS Studio: a cena muda, o microfone é silenciado, a tela de pausa abre, a câmera vai para tela cheia. Quem transmite com um monitor só pode controlar tudo pelo celular, sem sair do jogo.

**O OBS não é obrigatório.** Botões, macros, áudio e controle de janelas funcionam sem ele; ao conectar o OBS, os recursos de transmissão são liberados.

<p align="center">
  <a href="https://github.com/yongasoft/yongastream/releases/latest"><img src="logo/indir-pt-br.svg" alt="Baixar para Windows" height="64"></a>
</p>

<p align="center">
  <img src="logo/ekran/pt-br-phone.png" alt="Painel de botões em um celular" width="190">
  <img src="logo/ekran/pt-br-pc.png" alt="Painéis no PC" width="640">
</p>

- **Sem conta no yongastream, sem nuvem.** Seus dados ficam no seu próprio computador, e o celular se conecta pelo Wi-Fi da sua casa. A internet é usada só pelos recursos que você ativar: uma conta da Twitch, a Multitransmissão, links; uma vez por dia o programa também verifica se há uma versão nova, e você pode desativar isso ([todas as conexões](PRIVACY.md) (English)).
- **Nada para instalar no celular.** Ele abre no navegador do celular; você pode adicioná-lo à tela inicial.
- **Sem emulação de teclas:** os comandos do OBS passam pelo recurso WebSocket do próprio OBS, então funciona com um jogo em primeiro plano.
- **Qualquer pessoa pode ler o código.** Você (ou alguém de sua confiança) pode conferir o que ele faz. Licença abaixo.

> **Status: primeiro beta aberto.** Ele foi pouco testado com configurações reais de OBS, celulares e contas. Teste uma vez antes de uma transmissão importante. **Estamos esperando o seu feedback:** [Issues](../../issues) ou contact@yongasoft.com. **Só para Windows** por enquanto.

| Idioma | Tradução |
|---|---|
| **Turco** | Idioma original |
| Os demais | Tradução por IA |

---

## O que ele faz

- **Painel de botões:** trocar de cena, silenciar/reativar o som, mostrar/ocultar fontes, ativar filtros, escolher uma transição, iniciar/parar a transmissão, gravação, replay, câmera virtual, modo estúdio, captura de tela. Botões importantes podem exigir "segurar para apertar" ou ter uma contagem regressiva.
- **Modo pausa e câmera em tela cheia:** um botão para a cena de pausa com os microfones silenciados; a câmera vai para tela cheia com um fade suave.
- **Telas da transmissão:** telas de "começa já já", de pausa e de pausa curta (contagem regressiva, som de sino), banner de redes sociais. São adicionadas ao OBS com um clique e atualizadas ao vivo. Já vêm com um visual pronto; você pode trocá-lo por uma imagem sua.
- **Conta da Twitch (opcional; contas do YouTube em breve):** chat no celular e no computador; seguidores, inscrições, bits e raids; o número de espectadores; uma prévia da sua própria transmissão. O programa só lê, nunca escreve no seu chat. Testado com uma conta real (13.12.2026), mas só um pouco até agora.
- **Alertas na transmissão:** uma tela rápida com uma imagem, o nome e um som quando alguém segue, se inscreve, dá uma inscrição de presente, envia bits ou faz uma raid. Endereços de internet nas mensagens dos espectadores são filtrados; você pode adicionar palavras para ocultar.
- **Comandos do chat (experimental):** um espectador digita `!nome` e uma macro que você escolheu roda; você decide quem pode usar e com que frequência. Pouco testado em uma transmissão real até agora; se você experimentar, conte para a gente.
- **Multitransmissão (experimental):** envia a transmissão única do OBS para várias plataformas sem recodificá-la. Cada plataforma tem suas próprias regras sobre transmitir em outro lugar ao mesmo tempo; confira-as antes de ativar.
- **Banners de informação, barras de progresso, contadores e listas** na transmissão, controlados pelo celular.
- **Foto e clipe:** um botão tira uma foto ou grava um clipe do momento da transmissão.
- **Marcadores de edição:** durante a gravação, coloque marcadores como "cortar aqui" ou "arrumar o som"; eles são salvos ao lado da gravação em um arquivo que o seu programa de edição também consegue abrir (Premiere e Final Cut).
- **Efeitos sonoros:** toque sons como aplausos, um sino ou uma buzina com um botão.
- **Macros (Windows):** atalhos de teclado, macros de vários passos, teclas de mídia, abrir programa/arquivo/pasta/site, textos prontos; volume e microfone do PC, troca da saída de áudio, volume por programa; rodas e controles deslizantes; botões que mudam sozinhos conforme o programa que está na frente.
- **Touchpad, teclado e janelas:** use o celular como touchpad ou teclado, veja os programas abertos e traga-os para a frente.
- **Automações:** uma lista de passos que roda em ordem, a partir de um botão ou sozinha quando algo acontece.
- **OBS pelo celular:** conteúdo das cenas, adicionar fontes e editar as configurações delas, volume, dispositivo de áudio, filtros (segure um botão por 1 segundo). Novas cenas a partir de um layout pronto; um mixer de áudio para o OBS e o Voicemeeter.
- **Indicadores:** saúde da transmissão (taxa de bits, quadros perdidos), PC (CPU, FPS, disco), relógio, cronômetro de pausa.
- **Vários dispositivos:** celular, tablet e PC se conectam ao mesmo tempo e todos mostram o mesmo estado. Cada dispositivo pode ter seu próprio layout e suas próprias páginas, e uma função (só acionar, página bloqueada, …).
- **Painéis (no PC):** arraste, redimensione, dê cor e ícone aos botões dentro de uma moldura com o tamanho exato de cada dispositivo.

## O que cada página faz

O menu à esquerda do programa tem **5 títulos e 22 páginas**. Os ícones são os mesmos do programa.

| Título | Páginas dentro dele |
|---|---|
| <img src="logo/menu/canli.svg" alt="" width="28"> **Transmissão** | 1. OBS · 2. Mixer · 3. Chat · 4. Telas · 5. Indicadores · 6. Plataformas · 7. Comandos do chat |
| <img src="logo/menu/birlestir.svg" alt="" width="28"> **Funções** | 1. Macros · 2. Programas · 3. Efeitos sonoros · 4. Automações |
| <img src="logo/menu/kartlar.svg" alt="" width="28"> **Biblioteca** | 1. Meus próprios botões · 2. Categorias · 3. Modelos de botão · 4. Botões prontos |
| <img src="logo/menu/tablet.svg" alt="" width="28"> **Painéis** | 1. Painéis · 2. Página por programa · 3. Dispositivos |
| <img src="logo/menu/ayar.svg" alt="" width="28"> **Configurações** | 1. Geral · 2. Conexões · 3. Guia · 4. Depuração |

### <img src="logo/menu/canli.svg" alt="" width="24"> Transmissão

É aqui que você comanda sua transmissão ao vivo.

| | Página | O que você faz aqui |
|---|---|---|
| <img src="logo/menu/katman.svg" alt="" width="28"> | **1. OBS** | Troque de cena; adicione, oculte e reordene fontes. Crie uma nova cena a partir de um layout pronto. |
| <img src="logo/menu/mikser.svg" alt="" width="28"> | **2. Mixer** | Veja o áudio do OBS ao vivo, abaixe o volume ou silencie. Se o Voicemeeter estiver instalado, você o controla por aqui também. |
| <img src="logo/menu/sohbet.svg" alt="" width="28"> | **3. Chat** | Leia o chat da sua transmissão. Aparece enquanto sua conta da Twitch estiver conectada. |
| <img src="logo/menu/ekran.svg" alt="" width="28"> | **4. Telas** | Prepare as telas de "começa já já", de pausa e de pausa curta, o banner social e o texto rolante, e envie-os para o OBS. |
| <img src="logo/menu/seviye.svg" alt="" width="28"> | **5. Indicadores** | Configure os contadores, listas, banners de informação e barras de progresso mostrados na transmissão. |
| <img src="logo/menu/site.svg" alt="" width="28"> | **6. Plataformas** | Conecte sua conta da Twitch, configure os alertas de seguidores e inscrições, ative a Multitransmissão. |
| <img src="logo/menu/fotograf.svg" alt="" width="28"> | **7. Comandos do chat** (experimental) | Escolha o que acontece quando um espectador digita um comando como `!foto`. |

### <img src="logo/menu/birlestir.svg" alt="" width="24"> Funções

É aqui que você prepara o que os seus botões vão fazer.

| | Página | O que você faz aqui |
|---|---|---|
| <img src="logo/menu/birlestir.svg" alt="" width="28"> | **1. Macros** | Monte uma ação a partir de passos: teclas, abrir um programa, som, texto. Rodas e controles deslizantes também ficam aqui. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Programas** | Adicione um programa, transforme os atalhos dele em botões, configure uma roda só para ele. |
| <img src="logo/menu/nota.svg" alt="" width="28"> | **3. Efeitos sonoros** | Toque sons como aplausos, um sino ou uma buzina com um botão. |
| <img src="logo/menu/degnek.svg" alt="" width="28"> | **4. Automações** | Coloque várias ações em ordem; elas rodam a partir de um botão ou sozinhas quando algo acontece. |

### <img src="logo/menu/kartlar.svg" alt="" width="24"> Biblioteca

É aqui que você guarda os seus botões.

| | Página | O que você faz aqui |
|---|---|---|
| <img src="logo/menu/yildiz.svg" alt="" width="28"> | **1. Meus próprios botões** | Salve um botão que você criou e use-o de novo em outro painel. |
| <img src="logo/menu/klasor.svg" alt="" width="28"> | **2. Categorias** | Organize seus botões em grupos. |
| <img src="logo/menu/kopyala.svg" alt="" width="28"> | **3. Modelos de botão** | Salve um visual de botão de que você gosta. |
| <img src="logo/menu/katman.svg" alt="" width="28"> | **4. Botões prontos** | Transforme tudo que está no OBS em botões com um só toque. |

### <img src="logo/menu/tablet.svg" alt="" width="24"> Painéis

É aqui que você decide o que o seu celular mostra.

| | Página | O que você faz aqui |
|---|---|---|
| <img src="logo/menu/tablet.svg" alt="" width="28"> | **1. Painéis** | Arraste botões para uma moldura do tamanho do seu celular, organize-os e envie para o celular. |
| <img src="logo/menu/gecis.svg" alt="" width="28"> | **2. Página por programa** | Mude a página do celular conforme o programa que está na frente no PC. |
| <img src="logo/menu/telefon.svg" alt="" width="28"> | **3. Dispositivos** | Conecte um celular com um QR code, escolha as permissões dele e o que ele mostra. |

### <img src="logo/menu/ayar.svg" alt="" width="24"> Configurações

As configurações do próprio programa.

| | Página | O que você faz aqui |
|---|---|---|
| <img src="logo/menu/ayar.svg" alt="" width="28"> | **1. Geral** | Conexão com o OBS, aparência, idioma, backup, redefinição, Robô de teste e Relatar um problema. |
| <img src="logo/menu/program.svg" alt="" width="28"> | **2. Conexões** | O lugar para serviços que não sejam contas de plataformas; vazio nesta versão. |
| <img src="logo/menu/rehber.svg" alt="" width="28"> | **3. Guia** | Encontre uma explicação e uma demonstração passo a passo de cada recurso. |
| <img src="logo/menu/bocek.svg" alt="" width="28"> | **4. Depuração** | Veja os últimos comandos, erros e o desempenho da transmissão. |

<img src="logo/menu/zil.svg" alt="" width="24"> O **sino** na parte de baixo do menu mostra as notificações e o aviso de uma nova versão.

### O que ele não faz

- Ele não escreve no seu chat nem publica nada pela sua conta; ele só lê.
- Ele não obriga você a instalar um aplicativo no celular nem a se cadastrar em nada.
- Ele não envia seus dados para a gente.
- Ele não se atualiza sozinho; ele avisa sobre uma nova versão e você a instala.
- Por enquanto, o chat e os alertas funcionam **só com a Twitch**. As contas do YouTube chegam em breve; o Kick está planejado, mas ainda não está disponível.
- Ele não serve para uso pela internet, fora da sua rede doméstica.

## Como usar no celular

No celular, a tela inteira é para os seus botões; nenhum menu ocupa espaço. Você chega a todos os lugares pela **barra fina bem na parte de baixo**.

### 1. A barra fina na parte de baixo

<table><tr><td width="400"><img src="logo/ekran/pt-br-tel-cubuk.png" alt="A barra na parte de baixo da tela, ampliada" width="380"></td><td>

Ela tem três partes:

- **(1) Esquerda:** toque para ir ao **painel anterior**.
- **(2) Meio:** toque para abrir a **Central de painéis**.
- **(3) Direita:** toque para ir ao **próximo painel**.

A cor das partes esquerda e direita é a cor do painel para onde você vai. A pequena linha no meio mostra o OBS: verde significa conectado, vermelho significa não conectado.

Você também pode trocar de painel sem tocar na barra, deslizando a tela para a esquerda ou para a direita.

</td></tr></table>

### 2. Central de painéis

É o menu principal do programa no celular. **Para abri-la, toque uma vez no meio da barra.**

<table><tr><td width="290"><img src="logo/ekran/pt-br-tel-merkez.png" alt="Central de painéis" width="270"></td><td>

- **(1) Painéis:** todas as suas páginas de botões estão aqui. Toque em uma para abri-la. Segure e arraste para mudar a ordem.
- **(2) Painéis recentes:** mostra seus painéis como imagens pequenas (veja o 4).
- **(3) Seções:**
  - **Macro:** seus botões de macro
  - **Telas:** as telas de início e de pausa que você mostra na transmissão
  - **OBS:** suas cenas e o que há nelas
  - **Mixer:** os níveis de volume
  - **Configurações:** configurações do programa e deste celular
  - **Chat:** aparece aqui se a sua conta de transmissão estiver conectada
- **(4) Recarregar:** carrega a página de novo se algo na tela travar.

**Para fechá-la,** puxe-a para baixo, toque em uma área vazia ou aperte o botão voltar do celular. O botão voltar também leva você de uma seção de volta aos seus botões.

</td></tr></table>

### 3. Se você tem muitos painéis: segure e deslize

<table><tr><td width="290"><img src="logo/ekran/pt-br-tel-cubuk-tut.png" alt="Segurando o meio da barra e deslizando" width="270"></td><td>

1. **Segure o meio** da barra. As cores dos seus painéis se alinham na barra **(2)**.
2. Sem tirar o dedo, **deslize para a esquerda ou para a direita**. Uma imagem pequena e o nome do painel selecionado aparecem acima do seu dedo **(1)**.
3. **Solte** no que você quer; esse painel abre.

</td></tr></table>

### 4. Painéis recentes

<table><tr><td width="290"><img src="logo/ekran/pt-br-tel-son-paneller.png" alt="Painéis recentes" width="270"></td><td>

Funciona como a tela de "aplicativos recentes" do seu celular. Central de painéis → **Painéis recentes**.

- **Toque** em um cartão **(1):** você vai para esse painel.
- **Arraste** um cartão **para cima:** o painel fica oculto neste celular. Ele não é apagado; traga-o de volta com **Desfazer** na parte de baixo ou pela Central de painéis.

</td></tr></table>

### 5. Botões: tocar ou segurar

<table><tr><td width="290"><img src="logo/ekran/pt-br-tel-dugme.png" alt="Botões com uma engrenagem no canto" width="270"></td><td width="290"><img src="logo/ekran/pt-br-tel-dugme-ayar.png" alt="As configurações que abrem quando você segura o botão do microfone" width="270"></td></tr></table>

- **Tocar:** o botão faz o trabalho dele. Toque no microfone e ele é silenciado; toque de novo e ele volta.
- **Segure um botão com uma pequena engrenagem no canto (1) por 1 segundo:** as configurações dele abrem (imagem à direita). Mude o volume e aperte **Confirmar e enviar**.
- **Um botão marcado com "SEGURE"** é protegido contra toques acidentais; você precisa segurá-lo para ele funcionar.

O que o celular mostra depende das permissões que você deu a esse dispositivo no PC. Tudo é igual em um tablet, só que a tela é mais larga.

## Requisitos

- Windows 10 ou 11
- PC e celular na **mesma rede Wi-Fi doméstica**; no Windows, o perfil de rede precisa ser "Particular".
- Opcional, para os recursos de transmissão: OBS Studio 30 ou mais novo (o recurso WebSocket já vem incluído)
- **O programa também funciona sem internet.** Botões, macros, áudio e controle do OBS funcionam pelo Wi-Fi da sua casa. **Para que a internet é necessária?** Para se conectar às plataformas de streaming (live, chat, alertas), para os botões que abrem sites e para o aviso de uma nova versão. Por enquanto, o chat e os alertas só existem para a Twitch; o YouTube chega em breve e o Kick está planejado.

O painel abre no navegador de outros dispositivos da mesma rede. Para os botões funcionarem, um certificado é instalado uma vez no dispositivo:

| Dispositivo | Certificado | Adicionar à tela inicial | Testado |
|---|---|---|---|
| Celular / tablet Android | Instalar uma vez | Sim | Sim |
| iPhone / iPad | Instalar uma vez | Sim | Ainda não; se você experimentar, conte para a gente |
| Mac ou outro computador | Instalar uma vez | Não é necessário | Ainda não; se você experimentar, conte para a gente |

## Instalação

1. **Baixe somente desta página.** Pegue o `yongastream-kurulum-x.y.z.exe` mais novo na [página da última versão](https://github.com/yongasoft/yongastream/releases/latest) e execute-o.
2. **O Windows pode mostrar "O Windows protegeu o computador / Editor desconhecido".** O programa ainda não tem assinatura de código (a assinatura é um processo pago à parte). Escolha **Mais informações → Executar assim mesmo**.
   - Se você não confia nele, pode ler o código e compilá-lo você mesmo (veja "Desenvolvimento"). A página da versão mostra o checksum (SHA-256) do arquivo e o commit a partir do qual ele foi compilado.
3. A primeira página do instalador diz o que o programa faz e o que ele não faz. Por favor, leia.

## Primeiro uso

1. **Conecte o celular:** escaneie o QR code em Painéis → Dispositivos com a câmera do celular. Depois, **instale uma vez um certificado de segurança no celular** (os passos aparecem na tela). A partir daí, você pode usar o painel no navegador ou pela tela inicial. **Sem o certificado, o painel só mostra o estado e os botões não funcionam;** o motivo está mais abaixo, na parte sobre o que protege você. Se você escolheu primeiro continuar sem criptografia: instale o certificado, remova o acesso do celular em Painéis → Dispositivos e faça o pareamento de novo.
2. **Se você usa o OBS, conecte-o (opcional):** feche o OBS e aperte *Conectar o OBS* na primeira abertura ou em Configurações → Geral. O programa grava no arquivo de configurações do WebSocket do OBS: ele ativa o WebSocket e, se não houver senha, define uma aleatória (uma senha já existente é mantida); depois abre o OBS e se conecta. Para fazer você mesmo: OBS → Tools → WebSocket Server Settings → *Enable WebSocket server*. Você não precisa copiar a senha: o yongastream a lê das configurações do próprio OBS.
3. **Crie os botões do OBS:** em Biblioteca → Botões prontos, *Puxar do OBS* transforma tudo que está no OBS em botões prontos.

4. **Se você quer chat e alertas, conecte sua conta (opcional):** Transmissão → Plataformas → *Conectar conta*. Você entra na página da própria plataforma; sua senha nunca chega ao programa. **Contas do YouTube não podem ser conectadas nesta versão; isso vem em breve** (a linha mostra *Em breve*). Você ainda pode enviar sua transmissão para o YouTube com a Multitransmissão.

### Usar outro computador como painel

Você também pode transformar um notebook parado em painel; nada é instalado nele, basta um navegador. Por enquanto são alguns passos a mais do que no celular; pretendemos facilitar isso depois. Ainda não foi testado em um segundo computador de verdade; se você testar, escreva para nós.

1. Os dois computadores precisam estar na mesma rede doméstica. Encontre o endereço IP **do computador onde o yongastream está instalado**. Basta uma destas formas:
   - **Com o celular (a mais fácil):** escaneie com o celular o QR code em Painéis → Dispositivos. Veja o endereço no topo da página que abre: os números com pontos antes dos dois-pontos (`:`) são o endereço IP. Você não precisa fazer mais nada no celular.
   - **Nas configurações do Windows:** Configurações → Rede e Internet → Wi-Fi (ou Ethernet, se usar cabo) → propriedades da sua conexão → *Endereço IPv4*.
   - **Com um comando:** digite `cmd` no menu Iniciar, pressione Enter e digite `ipconfig` na janela que abre. Veja a linha *Endereço IPv4*.

   Em uma rede doméstica, o endereço normalmente começa com `192.168.`. Se aparecer mais de um, use o que está em Wi-Fi ou Ethernet, não o de uma VPN. O endereço pode mudar com o tempo; se parar de conectar, consulte de novo.

2. No navegador do outro computador, digite este endereço com o seu próprio endereço IP: `http://ENDEREÇO-IP:8787/kurulum.html`
3. Instale o certificado uma vez seguindo os passos da página que abre (há passos separados para Windows e Mac). Sem ele, os botões não funcionam.
4. Quando o painel abrir, digite o código de 8 letras que aparece em Painéis → Dispositivos no computador onde o yongastream está instalado e permita a conexão nele.
5. **Você está conectado.** O painel funciona como no celular: você clica em um botão e a tarefa é feita no computador onde o yongastream está instalado. Nesse computador você escolhe quais botões aparecem, em Painéis → Painéis. Adicione a página aos favoritos do navegador; na próxima vez é só abri-la, sem repetir estes passos.

Mais ajuda está embutida no programa: **Configurações → Guia**.

<p align="center">
  <img src="logo/ekran/pt-br-guide.png" alt="Guia" width="640">
</p>

## Segurança e transparência

Este programa constrói uma ponte entre o seu celular e o seu computador. Antes de confiar em um programa assim, você tem o direito de saber o que ele faz. Abaixo escrevemos, do jeito que é, o que fazemos, o que não fazemos e o que não sabemos.

### Como este programa foi escrito

Eu não sou desenvolvedor de software. A ideia, o design e o jeito como o programa funciona são meus; todo o código foi escrito pelo Claude Code, uma ferramenta de IA. Meu trabalho foi decidir o que construir, pesquisar padrões de segurança e pedir que fossem aplicados, e testar o resultado.

A história completa, contada com um pouco menos de seriedade: [Como este programa nasceu](WHY.pt-br.md).

O que foi feito pela segurança: quando você abre o aplicativo pelo atalho da tela inicial, a conexão entre o seu celular e o seu computador é criptografada, um dispositivo conectado sem criptografia só pode olhar, só dispositivos que você aprovar podem se conectar, botões e macros não têm linha de comando livre, e o programa passa por verificações de segurança automatizadas.

Mesmo assim, nenhum programa é 100% seguro, e eu não posso garantir que este seja. Por isso qualquer pessoa pode ler o código e conferir. Se você encontrar um problema, escreva para contact@yongasoft.com; vou corrigi-lo o mais rápido que puder e publicar a correção em uma nova versão.

Eu não aceito alterações de código de fora. O motivo é a segurança: não quero uma situação em que eu não possa ter certeza de quem adicionou o quê ao código.

### Onde estão os seus dados

- **Suas configurações e logins ficam no seu próprio computador.** Não existe conta no yongastream. Nenhum dado chega até nós; sem rastreamento, sem estatísticas, sem anúncios.
- **Sem nenhuma conta conectada, o programa não fez nenhuma conexão com a internet na nossa medição** (10.12.2026): ele rodou por 6 minutos em uma configuração de teste e as conexões de todos os seus processos foram registradas; todas foram para este computador e para a rede doméstica. A verificação diária de nova versão foi adicionada depois disso. As conexões com uma conta, com a Multitransmissão ou com um celular ainda não foram medidas. Você pode fazer a mesma medição você mesmo: `npm run ag-olcumu`.
- **O que usa a internet é o que você ativa:** uma **conta da Twitch** conectada (enquanto ela estiver conectada, o programa fala com a Twitch), a **prévia da transmissão**, a **Multitransmissão** (sua transmissão vai para os endereços que você digitou) e os links, que abrem no seu próprio navegador. O motor em que o programa é construído (Electron) também faz algumas coisas por conta própria.
- **A lista completa, com como desativar cada item:** [PRIVACY.md](PRIVACY.md) (English). Aviso de nova versão: no máximo uma vez por dia o programa pergunta ao GitHub se há uma versão mais nova. Nada sobre você é enviado (o GitHub vê o seu endereço IP), nada é baixado nem instalado, e você pode desativar isso em Configurações → Geral → Sobre.
- Seu celular se conecta ao programa pela sua rede doméstica (Wi-Fi), não pela internet.

### O que protege você

- **Só dispositivos que você aprova podem se conectar.** Você pareia um celular uma vez, sentado diante do computador; o código de pareamento funciona uma única vez.
- **Quando você abre o aplicativo pelo atalho da tela inicial, a conexão é criptografada.** O mesmo vale no navegador de um celular que tem o certificado. Um dispositivo conectado sem criptografia só pode olhar, não pode fazer nada. A conexão criptografada usa a versão de criptografia mais nova (TLS 1.3); as mais antigas são recusadas. A troca de chaves usa um método também projetado para resistir a futuros computadores quânticos.
- **Por que pedimos um certificado?** Sem ele, o celular e o computador conversam sem criptografia na sua rede doméstica. Alguém no mesmo Wi-Fi poderia ler essa conversa, copiar a identidade do seu celular e apertar os botões no seu lugar: encerrar sua live ou executar uma macro no seu computador. Por isso, um celular sem certificado só pode olhar. Mesmo assim, alguém na mesma rede poderia ler o que o painel mostra. O certificado só vale entre o seu celular e este computador, em endereços da rede doméstica; ele não afeta nenhuma outra conexão do celular, e você pode removê-lo quando quiser.
- **Botões e macros só fazem as ações que foram definidas.** As macros não têm linha de comando livre; caminhos de programas e arquivos são definidos somente no computador. **Atenção:** usar o celular como teclado ou touchpad é como estar sentado diante do computador; um celular com o teclado ativado também pode executar programas e comandos. O teclado está sempre ativado para dispositivos Dono, funciona em um dispositivo Normal só se você permitir no computador, e nunca funciona em um dispositivo Bloqueado. O touchpad (mouse) também está ativado para dispositivos Normal; deixe Bloqueado um dispositivo em que você não confia: nele o touchpad só funciona se você o colocar na página bloqueada do dispositivo. Dê a função Dono e a permissão de teclado somente aos seus próprios dispositivos.
- **Todo dispositivo tem um nível de permissão.** Você pode deixar um dispositivo só apertar botões, ou prendê-lo a uma única página.
- **Suas senhas são guardadas criptografadas.** Suas chaves de transmissão, logins de plataformas e uma senha do OBS que você digitar são mantidos no seu computador com AES-256, atrás da proteção do próprio Windows; copiados para outro computador, os arquivos não podem ser abertos. Se o programa lê a senha do OBS a partir do OBS, ele não guarda cópia; a senha fica no arquivo de configurações do próprio OBS. Nada disso é enviado ao celular.

### Como verificamos

- **Auditoria de segurança:** verificações automatizadas rodam contra uma cópia do programa (a criptografia fraca é recusada, um dispositivo não pareado consegue entrar, um dispositivo sem permissão consegue mudar configurações, as senhas são legíveis no disco). Última execução (16.12.2026): 489 passaram, 0 falharam, 2 ignoradas. Uma verificação que não é sobre segurança (a janela de aviso "o programa não conseguiu iniciar" ficando por cima) falha de vez em quando; ela falhou na execução anterior a esta, e a causa ainda não foi encontrada.
- **Teste de ataque:** cenários que agem como alguém mal-intencionado (adivinhar o código, fingir ser outro dispositivo, aumentar a própria permissão). Última execução (16.12.2026): 58 cenários, todas as 901 verificações passaram, 0 falharam.
- **Revisão separada:** alterações que mexem com segurança são lidas de novo por uma sessão de IA separada, que não as escreveu, procurando brechas.
- Essas ferramentas são publicadas junto com o código; você pode rodá-las no seu próprio computador e ver o mesmo resultado (`npm run guvenlik-denetim`, `npm run saldiri-denemesi`).

### O que não fizemos e lacunas conhecidas

- **Nenhuma empresa de segurança independente auditou este programa.** Nós escrevemos as verificações acima e nós as rodamos.
- A Twitch foi testada com uma conta real (13.12.2026), mas só um pouco; os recursos mais novos também foram pouco testados com OBS e celulares reais.
- O programa não foi testado contra um atacante de verdade; os testes são os cenários que conseguimos imaginar.
- Alguns navegadores de celular escolhem criptografia de 128 bits em vez de 256 bits; o programa não consegue impedir isso no momento. 128 bits é comum hoje e não está quebrado, mas nossa meta era 256.
- A conexão não foi medida em um iPhone.
- O programa está em desenvolvimento (beta). Teste uma vez antes de uma transmissão importante.

### O que você pode fazer

- Use o programa na sua própria rede doméstica; não use em Wi-Fi público ou compartilhado (cafés, alojamentos, hotéis).
- Dê permissão total somente ao seu próprio dispositivo.
- No programa, Painéis → Dispositivos → Dispositivos pareados mostra se a conexão é criptografada; o botão *Relatório de segurança* ali grava em um arquivo as proteções e as verificações feitas naquele momento.
- Não use macros em jogos ou programas em que elas possam fazer você ser banido. O que você faz com o programa é responsabilidade sua.

### Detalhes técnicos

- Ele abre duas portas no seu PC: **8787** e **8788**. A regra do firewall do Windows adicionada pelo instalador as permite somente em redes privadas (domésticas). **Não abra portas no seu roteador.**
- Um certificado específico do seu PC é gerado para a rede doméstica; ele é válido somente para endereços da rede doméstica.
- As configurações são guardadas em `%APPDATA%\yongastream`.
- Todos os detalhes técnicos (métodos usados, o que fica guardado onde, modelo de ameaças): [SECURITY-DETAILS.md](SECURITY-DETAILS.md) (English).

### Se você encontrar um problema

- **Se você encontrou uma brecha de segurança, por favor não a publique abertamente.** Relate-a primeiro em particular: contact@yongasoft.com (detalhes: [SECURITY.md](SECURITY.md) (English)). A correção é anunciada quando for lançada.
- As correções vão para a versão mais nova; use sempre a versão mais nova.
- Não posso prometer um prazo de resposta; sou uma pessoa só. Respondo o mais rápido que puder.

## Relatos de bugs

- **Relatos de bugs são bem-vindos:** use a página [Issues](../../issues). *O que eu fiz, o que aconteceu* e a saída do **Copiar registro** do programa já bastam. Por favor, não cole chaves de transmissão, senhas nem dados pessoais.
- **Contribuições de código não são aceitas** (o motivo está acima). Pull requests serão fechados; ideias são bem-vindas como issues.

## Limites conhecidos

- Só para Windows.
- Se o endereço (IP) do seu PC na rede doméstica mudar, talvez você precise escanear o QR code de novo. Dar um IP fixo ao PC no seu roteador evita isso.
- Depois de uma atualização, as telas do yongastream no OBS se atualizam sozinhas no primeiro salvamento (elas parecem vazias por um instante). Não atualize durante uma transmissão.
- Se o PC entrar em suspensão, o programa também para.

## Desenvolvimento (ler ou compilar o código você mesmo)

O código usa nomes em turco (arquivos, variáveis). Pastas:

- `sunucu/`: o servidor no seu PC (conexão com o OBS, conexão com o celular, pareamento, certificado, funções)
- `arayuz/`: painel, editor, configurações; `arayuz/turkmorfizm/` é o motor visual, `arayuz/dil/` os arquivos de idioma
- `mevcut/`: telas da transmissão adicionadas ao OBS como fontes de navegador
- `masaustu/`: o programa para Windows (Electron)
- `araclar/`: ferramentas de auditoria e teste (auditoria de segurança, teste de ataque, medição de rede, …)

Você precisa do [Node.js](https://nodejs.org) 22.12 ou mais novo: `npm install`, depois `npm run program`.

Em uma cópia que você mesmo compilar, a Twitch mostra "ainda não está pronta" e o YouTube "Em breve": os nossos registros de aplicativo não estão no repositório. Para usá-los, registre o seu próprio aplicativo, coloque o arquivo dele em `sunucu/baglantilar/` e reinicie o programa:

- **Twitch:** registre um aplicativo no [console de desenvolvedor da Twitch](https://dev.twitch.tv/console/apps) e escolha **Public** como tipo de cliente. Escreva `{"client_id": "…"}` em `twitch-kimlik.json`. Não é preciso client secret.
- **YouTube:** crie um projeto no [Google Cloud](https://console.cloud.google.com), ative a **YouTube Data API v3**, preencha a tela de consentimento OAuth e adicione a sua conta como usuário de teste. Depois crie um cliente OAuth do tipo **TVs and Limited Input devices**, baixe o arquivo JSON dele e salve-o como `youtube-kimlik.json`.

Não compartilhe esses dois arquivos nem os adicione a um repositório. O `npm run paketle` não coloca o arquivo do YouTube no pacote.

## Licença

**Qualquer pessoa pode ler o código; uso comercial e venda não são permitidos.** [PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) mais os Termos Adicionais da YongaSoft. Texto completo: [LICENSE](LICENSE) (English). Esta não é uma licença "de código aberto" no sentido usual: os direitos são limitados como abaixo.

- Você pode ler, baixar, executar e alterar o código para si mesmo.
- Você pode usá-lo nas suas próprias transmissões, mesmo que o seu canal ganhe dinheiro.
- Você não pode vendê-lo nem alugá-lo, nem colocá-lo em um produto ou serviço pago.
- Você pode compartilhá-lo gratuitamente, junto com o arquivo LICENSE inteiro. Se você compartilhar uma versão alterada: entregue também o código-fonte dela, gratuitamente, use um nome diferente, não use o logotipo nem o ícone do aplicativo yongastream, e diga claramente que não é a versão oficial.
- Os nomes "yongastream", "Yonga" e "YongaSoft" e o logotipo não podem ser usados sem permissão; uma nota verdadeira como "baseado no yongastream" é permitida.
- Para qualquer outro uso: contact@yongasoft.com

Licenças de terceiros: [THIRD-PARTY-LICENSES.md](THIRD-PARTY-LICENSES.md).

Este programa não é afiliado nem endossado pela Kick, pela Twitch, pelo YouTube, pelo OBS Project nem por qualquer outra empresa; os nomes delas aparecem apenas para descrever a compatibilidade.

## Aviso legal

O programa é fornecido como está. Os botões controlam a sua transmissão real; o uso é por sua conta e risco.

---

Contato: contact@yongasoft.com · Dono: YongaSoft
