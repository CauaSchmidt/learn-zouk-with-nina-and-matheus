/*
  CONTEÚDO EDITÁVEL DO SITE
  ------------------------------------------------------------
  Para atualizar agenda, cursos, vídeos ou contatos, mexa só neste arquivo.

  Textos com tradução usam { en: "...", pt: "...", es: "..." }.
  Se só tiver o inglês, pode escrever o texto direto, entre aspas.

  Eventos (agenda):
    - startDate / endDate no formato "AAAA-MM-DD"
    - instructor: "both" (os dois), "nina" ou "matheus"
    - name: o nome do evento; se precisar traduzir, { en: "...", pt: "...", es: "..." }
    - location: "Cidade, País" (ex.: "Denver, USA")
    - isLocation: true  = workshop numa cidade (mostra botão de aula particular pelo WhatsApp)
                  false = festival/congresso (entra também na faixa de palcos)
    - link: site do evento (opcional)
    - instagram: Instagram do evento (opcional)
    Se tiver link ou instagram, aparece o botão "View more" com os dois.
  Cada fim de semana do calendário mostra os eventos daquele fim de semana.
  Fim de semana sem evento aparece como "livre", com botão para convidar.
*/
window.SITE = {
  contact: {
    // WhatsApp principal (Matheus): convites, aulas e contato geral
    whatsapp: "5519992955198",
    phoneLabel: "+55 19 99295-5198",
    // WhatsApp da Nina: tudo que for só dela (Nina's Team, aula particular em evento só com a Nina)
    whatsappNina: "5519989602696",
    phoneLabelNina: "+55 19 98960-2696",
    email: "ninaandmatheus@gmail.com",
    instagram: "ninaandmatheus"
  },

  links: {
    lab: "https://lab.dance/n&m",
    youtube: "https://www.youtube.com/channel/UCXe6U9JXZSR_pXQboFrRehA",
    instagram: "https://www.instagram.com/ninaandmatheus",
    instagramNina: "https://www.instagram.com/ninadarbello",
    instagramMatheus: "https://www.instagram.com/thsfranco"
  },

  // Período mostrado no calendário (mês inicial e mês final)
  calendar: { from: "2026-12", to: "2027-12" },

  // Coordenadas das cidades para o mapa da turnê: "Cidade, País": [latitude, longitude]
  // Cidade nova na agenda? Adicione aqui (dá para pegar no Google Maps).
  home: "Campinas, Brazil",
  places: {
    "Campinas, Brazil": [-22.91, -47.06],
    "São Paulo, Brazil": [-23.55, -46.63],
    "Rio de Janeiro, Brazil": [-22.91, -43.17],
    "Uberlândia, Brazil": [-18.92, -48.28],
    "Curitiba, Brazil": [-25.43, -49.27],
    "Cuiabá, Brazil": [-15.6, -56.1],
    "Denver, USA": [39.74, -104.99],
    "Miami, USA": [25.76, -80.19],
    "Miami Beach, USA": [25.79, -80.13],
    "New York, USA": [40.71, -74.0],
    "Boston, USA": [42.36, -71.06],
    "Taipei, Taiwan": [25.03, 121.56],
    "Tokyo, Japan": [35.68, 139.69],
    "Seoul, South Korea": [37.57, 126.98],
    "Kuala Lumpur, Malaysia": [3.14, 101.69],
    "Auckland, New Zealand": [-36.85, 174.76],
    "Melbourne, Australia": [-37.81, 144.96],
    "Katowice, Poland": [50.26, 19.02],
    "Warsaw, Poland": [52.23, 21.01],
    "Brno, Czech Republic": [49.19, 16.61],
    "Paris, France": [48.86, 2.35],
    "Lyon, France": [45.76, 4.84],
    "Amsterdam, Netherlands": [52.37, 4.9],
    "Portugal": [38.72, -9.14],
    "Rome, Italy": [41.9, 12.5],
    "Vietnam": [16.05, 108.2],
    "Taiwan": [23.7, 120.96],
    "Washington DC, USA": [38.91, -77.04],
    "Bali, Indonesia": [-8.4, 115.19],
    "Brisbane, Australia": [-27.47, 153.03],
    "Croatia": [45.1, 15.2]
  },

  // Fins de semana SEM evento (a chave é a sexta-feira, "AAAA-MM-DD"):
  //   { closed: true }  = não vão trabalhar; aparece "Indisponível", sem botão de convite
  //   { region: "eu" }  = vão estar nessa região e aceitam convites ("eu" Europa, "us" EUA, "br" Brasil)
  //   weekdaysFrom: "AAAA-MM-DD" = também livres nessa região durante a semana, desse dia até a sexta
  // Em fim de semana COM evento só do Matheus:
  //   { nina: "br" }    = mostra "A Nina está disponível no Brasil", com convite para o WhatsApp dela
  // Fim de semana que não estiver aqui nem tiver evento aparece como "livre".
  weekends: {
    "2027-01-01": { closed: true },
    "2027-01-08": { closed: true },
    "2027-01-22": { closed: true },
    "2027-01-29": { closed: true },
    "2027-02-05": { closed: true },
    "2027-02-26": { region: "eu" },
    "2027-03-05": { nina: "br" },
    "2027-03-12": { nina: "br" },
    "2027-03-19": { nina: "br" },
    "2027-03-26": { nina: "br" },
    "2027-04-09": { region: "us" },
    "2027-04-16": { region: "us" },
    "2027-05-14": { nina: "br" },
    "2027-05-28": { region: "us" },
    "2027-06-04": { region: "us" },
    "2027-06-11": { region: "us" },
    "2027-06-18": { region: "us" },
    "2027-06-25": { region: "br" },
    "2027-07-02": { region: "br" },
    "2027-07-09": { region: "br" },
    "2027-07-16": { region: "br" },
    "2027-07-30": { region: "us" },
    "2027-08-06": { region: "us" },
    "2027-08-13": { region: "us" },
    "2027-08-20": { closed: true },
    "2027-08-27": { closed: true },
    "2027-09-17": { region: "eu", weekdaysFrom: "2027-09-13" },
    "2027-09-24": { region: "eu" }
  },

  // Cursos à venda no Lab (lab.dance)
  products: [
    {
      title: "Welcome To Zouk",
      tag: { en: "Foundations", pt: "Fundamentos", es: "Fundamentos" },
      description: {
        en: "The Zouk foundations course by Nina & Matheus.",
        pt: "O curso de fundamentos de Zouk da Nina e do Matheus.",
        es: "El curso de fundamentos de Zouk de Nina y Matheus."
      },
      price: "US$ 79",
      url: "https://lab.dance/n&m/product/cmbmrevq60004rsu91t1i9d0l?lid=cm6o3o8ve004n9xkl8kbho4pj",
      image: "/img/duo-sitting-480.webp"
    },
    {
      title: "Choreo Journey 1",
      tag: { en: "Class videos", pt: "Vídeos das aulas", es: "Videos de las clases" },
      description: {
        en: "Six mini choreographies in Zouk or Lambada from Nina's first Solo Choreo Journey, broken down with the technique behind each move. For leaders and followers.",
        pt: "Seis mini coreografias de Zouk ou Lambada do primeiro Solo Choreo Journey da Nina, explicadas com a técnica por trás de cada movimento. Para condutores e conduzidos.",
        es: "Seis mini coreografías de Zouk o Lambada del primer Solo Choreo Journey de Nina, explicadas con la técnica detrás de cada movimiento. Para leaders y followers."
      },
      price: "US$ 60",
      url: "https://lab.dance/n&m/product/cmluueei002mnivq8itm6hfc2?lid=cm6o3o8ve004n9xkl8kbho4pj",
      image: "/img/duo-bw-480.webp"
    }
  ],

  // Nina's Team. Se um dia tiver link de inscrição, coloque em "url".
  // Sem link, o botão abre o Instagram da Nina, onde ela posta a coreografia-desafio da audição.
  mentoring: { url: "" },

  events: [
    // ---- Dezembro 2026 (fonte: lab.dance/n&m) ----
    { startDate: "2026-12-03", endDate: "2026-12-07", name: "Elevation Zouk Festival", location: "Denver, USA", isLocation: false, link: "https://www.elevationdenverzouk.com/", instructor: "both" },
    { startDate: "2026-12-17", endDate: "2026-12-22", name: "One Zouk Brazilian Congress", location: "São Paulo, Brazil", isLocation: false, instructor: "both" },

    // ---- 2027 ----
    { startDate: "2027-01-15", endDate: "2027-01-17", name: "International Zouk Congress (IZC)", location: "São Paulo, Brazil", isLocation: false, instructor: "both" },
    { startDate: "2027-02-12", endDate: "2027-02-14", name: "Warsaw Zouk Festival", location: "Warsaw, Poland", isLocation: false, instructor: "both" },
    { startDate: "2027-02-19", endDate: "2027-02-21", name: "Roma Brazil Vibes", location: "Rome, Italy", isLocation: false, instructor: "both" },
    { startDate: "2027-03-05", endDate: "2027-03-07", name: "Lambada Mastery", location: "Vietnam", isLocation: false, instructor: "matheus" },
    { startDate: "2027-03-12", endDate: "2027-03-28", name: { en: "Matheus in Taiwan", pt: "Matheus em Taiwan", es: "Matheus en Taiwán" }, location: "Taiwan", isLocation: true, instructor: "matheus" },
    { startDate: "2027-04-02", endDate: "2027-04-04", name: "Zouk Heat", location: "Washington DC, USA", isLocation: false, link: "https://www.tickettailor.com/events/zoukheat", instructor: "both" },
    { startDate: "2027-04-23", endDate: "2027-04-25", name: "Miami Zouk Festival", location: "Miami, USA", isLocation: false, instructor: "both" },
    { startDate: "2027-04-30", endDate: "2027-05-02", name: "Taiwan Zouk Festival", location: "Taipei, Taiwan", isLocation: false, link: "https://taiwanzoukfestival.com", instructor: "both" },
    { startDate: "2027-05-14", endDate: "2027-05-16", name: { en: "Matheus in Bali", pt: "Matheus em Bali", es: "Matheus en Bali" }, location: "Bali, Indonesia", isLocation: true, instructor: "matheus" },
    { startDate: "2027-05-21", endDate: "2027-05-23", name: "Zouk Central", location: "Auckland, New Zealand", isLocation: false, instructor: "both" },
    { startDate: "2027-07-23", endDate: "2027-07-25", name: "Casa do Zouk", location: "Brisbane, Australia", isLocation: false, instructor: "both" },
    { startDate: "2027-09-03", endDate: "2027-09-05", name: "ZoukTime Croatia", location: "Croatia", isLocation: false, instructor: "both" },
    { startDate: "2027-09-10", endDate: "2027-09-12", name: "ZoukTime Croatia", location: "Croatia", isLocation: false, instructor: "both" },

    // ---- Já passaram (ficam como histórico e na faixa de palcos) ----
    { startDate: "2025-01-08", endDate: "2025-01-12", name: "Rio Zouk Congress", location: "Rio de Janeiro, Brazil", isLocation: false, link: "https://lnk.bio/riozoukcongress", instructor: "both" },
    { startDate: "2025-01-16", endDate: "2025-01-20", name: "International Zouk Congress (IZC)", location: "Miami, USA", isLocation: false, instructor: "both" },
    { startDate: "2025-02-21", endDate: "2025-02-23", name: "Taiwan Zouk Festival", location: "Taipei, Taiwan", isLocation: false, link: "https://taiwanzoukfestival.com", instructor: "both" },
    { startDate: "2025-04-25", endDate: "2025-04-27", name: "Miami Beach Festival", location: "Miami Beach, USA", isLocation: false, link: "https://miamibeachfestival.com", instructor: "both" },
    { startDate: "2025-05-02", endDate: "2025-05-04", name: "Embrazouk", location: "São Paulo, Brazil", isLocation: false, link: "https://embrazouk.com", instructor: "both" },
    { startDate: "2025-07-25", endDate: "2025-07-27", name: "Casa do Zouk", location: "Rio de Janeiro, Brazil", isLocation: false, link: "https://casadozouk.com", instructor: "both" },
    { startDate: "2025-08-08", endDate: "2025-08-10", name: "Zouk On", location: "Campinas, Brazil", isLocation: false, link: "https://zoukon.com", instructor: "both" },
    { startDate: "2025-09-05", endDate: "2025-09-07", name: "UaiZouk", location: "Uberlândia, Brazil", isLocation: false, link: "https://uaizouk.com", instructor: "both" },
    { startDate: "2025-09-12", endDate: "2025-09-14", name: "ConectZouk", location: "Curitiba, Brazil", isLocation: false, link: "https://conectzouk.com", instructor: "both" },
    { startDate: "2025-11-07", endDate: "2025-11-09", name: "Silesian Zouk Festival", location: "Katowice, Poland", isLocation: false, link: "https://silesianzoukfestival.com", instructor: "both" },
    { startDate: "2025-11-14", endDate: "2025-11-16", name: "ZoukTime", location: "Brno, Czech Republic", isLocation: false, link: "https://zouktime.cz", instructor: "both" },
    { startDate: "2025-12-05", endDate: "2025-12-07", name: "Zouk Brasa", location: "Cuiabá, Brazil", isLocation: false, link: "https://zoukbrasa.com", instructor: "both" },
    { startDate: "2026-10-15", endDate: "2026-10-18", name: "Zouk Sense", location: "", isLocation: false, instructor: "both" },
    { startDate: "2026-11-05", endDate: "2026-11-08", name: "Zouk Fire", location: "", isLocation: false, instructor: "both" }
  ],

  // Festivais que não estão na agenda acima, mas aparecem na faixa de palcos
  extraStages: [
    { name: "Brazilian Dance Festival (BDF)", location: "Amsterdam, Netherlands" },
    { name: "Portugal Zouk Festival", location: "Portugal" },
    { name: "Zouk Town", location: "Lyon, France" }
  ],

  // O primeiro da lista é o que aparece no player (e o do botão "Watch the show" no topo)
  videos: [
    { id: "xe56teA5o4g", title: "Baila Mundo (BDF Amsterdam 2023)",
      description: { en: "Show at Brazilian Dance Festival, Amsterdam", pt: "Show no Brazilian Dance Festival, Amsterdã", es: "Show en el Brazilian Dance Festival, Ámsterdam" } },
    { id: "smGRd1Exxo4", title: "Portugal Zouk Festival 2025",
      description: { en: "Performance at Portugal Zouk Festival", pt: "Apresentação no Portugal Zouk Festival", es: "Presentación en el Portugal Zouk Festival" } },
    { id: "3rEzYgNMcGA", title: "Swipe Right (Elevation Zouk Festival 2024)",
      description: { en: "Choreography at Elevation Zouk Festival, Denver", pt: "Coreografia no Elevation Zouk Festival, Denver", es: "Coreografía en el Elevation Zouk Festival, Denver" } },
    { id: "0zG46s2L8Gw", title: "One Zouk 2024",
      description: { en: "Brazilian Zouk at One Zouk Brazilian Congress, São Paulo", pt: "Zouk Brasileiro no One Zouk Brazilian Congress, São Paulo", es: "Zouk Brasileño en el One Zouk Brazilian Congress, São Paulo" } }
  ]
};
