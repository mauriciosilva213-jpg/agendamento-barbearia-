import type { DicionarioComercial } from '@/constants/i18n/tipos'

export const COMERCIAL_EN: DicionarioComercial = {
  nav: {
    negocios: 'Businesses',
    salao: 'Beauty salon',
    barbearia: 'Barbershop',
    solucoes: 'Solutions',
    essencial: 'The essentials for your success',
    financas: 'Simplify your finances',
    comunicacao: 'Communication that goes further',
    expandir: 'Grow without limits',
    planos: 'Plans',
    video: 'Video',
    app: 'App',
    faq: 'FAQ',
    experiencias: 'Stories',
    quemSomos: 'About us',
    testeGratis: '{dias}-day free trial',
    jaSouCliente: 'I am a client',
    navAria: 'Commercial navigation',
  },
  hero: {
    badge: 'Platform for barbershops',
    titulo:
      'Smart management for beauty salons, barbershops, and aesthetic clinics — with your brand front and center.',
    descricaoAntes: '',
    descricaoDepois:
      'organizes bookings, services, professionals, and customer care on a modern platform, while each shop keeps its own name, logo, address, and contact on the client page.',
    explorarDemo: 'Explore demo shop',
    instalarApp: 'Install app',
    conhecerPlanos: 'See plans',
    identidade: 'BarberGold institutional identity · Smart Management',
    testeSelo: 'New',
    testeTitulo: '{dias} days free to try',
    testeDescricao: 'Every Gold Premium feature, no credit card and no commitment.',
    testeCta: 'Start my free trial',
  },
  video: {
    eyebrow: 'BarberGold · video',
    titulo: 'Salon & barbershop management at the pace of service',
    descricao:
      'See the operation vibe: organized schedule, mobile access, and customer focus — powered by BarberGold.',
  },
  app: {
    badge: 'Mobile app',
    titulo: 'Install BarberGold on Android and iPhone',
    descricao:
      'No app store and no extra fee: the app opens from the website, with a home-screen icon, so owners and staff can access the platform in one tap.',
    instalarAgora: 'Install app now',
    jaInstalado: 'App already installed on this device. Open it from the BarberGold home-screen icon.',
    ajudaIos: 'In Safari, tap Share → Add to Home Screen.',
    ajudaAndroid: 'In Chrome Android: menu ⋮ → Install app or Add to Home screen.',
    androidTitulo: 'Android',
    androidTexto: 'Chrome → Install app. Opens fullscreen like a native app.',
    iphoneTitulo: 'iPhone',
    iphoneTexto: 'Safari → Share → Add to Home Screen.',
    semCustoTitulo: 'No store fees',
    semCustoTexto: 'No Play Store or App Store needed — it uses the same BarberGold website.',
  },
  listaEspera: {
    eyebrow: 'Smart waitlist',
    selo: 'New',
    titulo: 'Never lose a chair to a last-minute cancellation again',
    descricao:
      'When a day or barber is fully booked, clients join the waitlist right from the booking page — no back-and-forth messages needed.',
    item1:
      'Automatic email alert: when someone cancels, waiting clients who left an email get an instant booking link.',
    item2:
      'One-click WhatsApp outreach: from the admin panel, your team opens WhatsApp with a pre-filled slot message.',
    item3:
      'No empty chairs: simple tracking of who is waiting, who was notified, and who booked the slot.',
  },
  novidades: {
    eyebrow: 'Higher revenue on autopilot',
    selo: 'New',
    titulo: 'Tools built to fill chairs and grow your average ticket',
    descricao:
      'Beyond 24/7 online booking, BarberGold helps your shop upsell combos and bring regulars back right on time.',
    portfolioTitulo: 'Shoppable cut portfolio',
    portfolioTexto:
      'Showcase your best cuts on your storefront. Clients tap "Book this cut" and go straight to booking that service.',
    upsellTitulo: 'Smart combo upsell',
    upsellTexto:
      'When a client picks a haircut, the system automatically suggests combos like Haircut + Beard before confirming.',
    retornoTitulo: 'Smart client rebooking',
    retornoTexto:
      'The panel learns each regular’s visit rhythm and surfaces a one-click WhatsApp nudge at the right time.',
    qrcodeTitulo: 'Counter QR Code & calendar',
    qrcodeTexto:
      'Print a ready-to-use counter card from the panel. Clients also save bookings to Google or Apple Calendar.',
  },
  identidade: {
    eyebrow: 'Brand preserved',
    titulo: 'Your shop in the spotlight, powered by BarberGold',
    descricao:
      'Each business gets its own booking page with name, subtitle, logo, phone, and address. If a shop has no logo yet, the platform shows a clean placeholder with its initials.',
    marca:
      'Shop brand first: clients immediately recognize where they are booking.',
    assinatura:
      'BarberGold signature on the platform: header, admin panel, and governance under one brand.',
    isolamento:
      'Per-shop isolation: schedule, services, professionals, and admins are separated by business.',
  },
  planos: {
    eyebrow: 'BarberGold · plans',
    titulo: 'Management that matches your shop’s pace',
    descricao:
      'Start with the essentials and upgrade as you grow. Every plan helps you organize the schedule and serve better; higher tiers expand team tools, automations, and operations.',
    maisPopular: 'Most popular',
    porMes: '/mo',
    tenhoInteresse: 'I am interested',
    observacao:
      'Note: Pro and Premium quotas count automatic messages sent by the system; manual reminders do not use the quota. The plan quota does not include Meta fees — those are billed separately. Premium includes the tax panel and history — automatic issuing only when the integration is active.',
    interesseWhatsapp: 'Hi! I am interested in the {plano} plan from BarberGold.',
  },
  faq: {
    eyebrow: 'BarberGold · FAQ',
    titulo: 'Frequently asked questions',
    descricao: 'Straight answers about migration, getting started, and what the platform covers today.',
    itens: {
      'migrar-agenda': {
        pergunta: 'Can I migrate from my current schedule?',
        resposta:
          'Yes. You can import your client list via CSV in the panel. Services, professionals, and business hours are set up in the platform so you can start booking the same day. Migration does not automatically bring historical appointments from other systems — only the client registry.',
      },
      'teste-gratis': {
        pergunta: 'Is there a free trial?',
        resposta:
          'Yes: {dias} days free with every Gold Premium feature, no credit card required. Create an account, confirm your email, and start using the panel. During this launch phase access remains open with no billing; when automated billing goes live, we will give advance notice.',
      },
      'tempo-configurar': {
        pergunta: 'How long does it take to start?',
        resposta:
          'Initial setup covers the business, services, professionals, and hours. Once the basics are set, the shop can take bookings the same day. Time depends on team size and the service list.',
      },
      'plano-um-barbeiro': {
        pergunta: 'I have only one barber. Which plan fits?',
        resposta:
          'With 1 barber on the roster, Gold Start at R$ 29.90/month is the fit. As the team grows, the system suggests Gold Pro or Gold Premium based on the number of professionals.',
      },
      'whatsapp-tarifas': {
        pergunta: 'Do WhatsApp messages cost extra?',
        resposta:
          'It depends on the plan and message type. Automatic-message quotas are included in Pro and Premium; manual reminders do not use the quota. Meta (WhatsApp Business) fees are billed separately from the BarberGold subscription.',
      },
    },
  },
  footer: {
    marca: 'BarberGold · Smart Management',
    aviso:
      'Access open with no billing in this phase · Sign-up is open; automated billing is not active yet.',
  },
  seletor: {
    aria: 'Site language',
    pt: 'PT',
    en: 'EN',
  },
}
