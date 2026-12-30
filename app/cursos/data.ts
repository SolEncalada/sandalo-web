export type CourseDetail = {
  slug: string;
  title: string;
  duration: string;
  pillarNum: string;
  pillarTitle: string;
  description: string;
  pdf?: string;
};

export const courses: CourseDetail[] = [
  {
    slug: "masaje-terapia",
    title: "Profesional del Bienestar – Masaje Terapia",
    duration: "200 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Perfecciona tus técnicas de masaje terapéutico en un taller de 200 horas que combina clases presenciales, virtuales y práctica profesional. Tendrás como base el Masaje Sueco y lo complementarás con piedras calientes, reflexología podal y aromaterapia básica, además de aprender a atender a tus clientes y a emprender con confianza. Al terminar recibes un certificado avalado en Masaje Terapia, y puedes continuar con los trámites opcionales: permiso ACESS, certificación del Ministerio de Trabajo y certificado de World Spa Organization.",
    pdf: "/pdf/profesional-del-bienestar-masaje-terapia.pdf",
  },
  {
    slug: "facialista-profesional",
    title: "Facialista Profesional",
    duration: "105 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Especialización en faciales de bienestar que integra cinco disciplinas: Kobido, Gua Sha, reflexología facial, movilización miofascial cervicocraneal y neurocosmética. Con 105 horas en modalidad híbrida, que combinan clases virtuales, jornadas prácticas presenciales supervisadas y prácticas autónomas, aprenderás a trabajar la piel y la musculatura facial con destreza y criterio, y a estructurar protocolos de faciales que puedes ofrecer como una nueva línea de servicios. Incluye manual académico, material didáctico, uniforme, evaluación de competencias, certificado de Sándalo Center y certificación de World Spa Organization (WSO).",
    pdf: "/pdf/facialista-profesional.pdf",
  },
  {
    slug: "masaje-tailandes",
    title: "Masaje Tailandés Profesional",
    duration: "120 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Taller certificado de 120 horas, con un 80 % de práctica, para dominar los protocolos y maniobras del masaje tradicional tailandés sin perder la esencia de la técnica. Aprenderás los orígenes y las líneas Sen, los puntos de acupresión, las técnicas de manipulación y presión, las posturas y los meridianos, y a crear rutinas personalizadas para las distintas condiciones de tus clientes. Combina clases virtuales, prácticas guiadas con supervisión, prácticas autónomas grabadas y revisadas, y jornadas prácticas con clientes reales, para que amplíes tus herramientas de trabajo en la industria del bienestar.",
    pdf: "/pdf/masaje-tailandes.pdf",
  },
  {
    slug: "gerenciamiento-spa",
    title: "Gerenciamiento Spa: Creando la Excelencia",
    duration: "100 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Programa para comprender y gestionar un Spa como unidad de negocio y experiencia: operaciones, cliente, talento humano, carta de servicios, costos, indicadores, calidad y rentabilidad.",
  },
  {
    slug: "aromaterapia",
    title: "Aromaterapia Profesional",
    duration: "80 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Desarrolla criterios para comprender propiedades y aplicaciones de los aceites esenciales e incorporarlos de forma responsable y estratégica a experiencias de masaje, Spa y bienestar.",
  },
  {
    slug: "reflexoterapia-podal-facial",
    title: "Reflexoterapia Integral Podal y Facial",
    duration: "80 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Integra reflexoterapia de pies y rostro para desarrollar precisión manual, comprender zonas reflejas y ampliar la propuesta profesional de bienestar.",
  },
  {
    slug: "masaje-silla",
    title: "Masaje Profesional en Silla",
    duration: "80 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Adapta el masaje profesional a silla ergonómica para servicios ágiles y versátiles en empresas, eventos, hoteles, activaciones y programas de bienestar corporativo.",
  },
  {
    slug: "shiatsu-ancestral",
    title: "Shiatsu Ancestral",
    duration: "80 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Amplía el repertorio manual mediante técnicas tradicionales japonesas de presión y secuencias corporales orientadas a relajación, equilibrio y bienestar integral.",
  },
  {
    slug: "gua-sha",
    title: "Gua Sha Corporal y Facial",
    duration: "60 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Forma en el manejo profesional de herramientas Gua Sha, principios, maniobras y secuencias para integrarlas correctamente en protocolos faciales y corporales.",
  },
  {
    slug: "tok-sen",
    title: "Técnica Tok Sen",
    duration: "60 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Especialización inspirada en una técnica tradicional del norte de Tailandia que utiliza herramientas específicas y percusión rítmica para enriquecer el repertorio del terapeuta corporal.",
  },
  {
    slug: "piedras-calientes",
    title: "Masaje con Piedras Calientes – Geotermoterapia",
    duration: "40 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Integra manejo térmico, seguridad, preparación, colocación y maniobras para utilizar las piedras calientes como recurso técnico y sensorial dentro de la experiencia Spa.",
  },
  {
    slug: "velos",
    title: "Balanceo Corporal con Velos",
    duration: "40 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Desarrolla movilizaciones, balanceos y estiramientos asistidos mediante telas, aportando fluidez y nuevas posibilidades al trabajo corporal.",
  },
  {
    slug: "pindas-herbales",
    title: "Masaje con Pindas Herbales",
    duration: "40 h",
    pillarNum: "01",
    pillarTitle: "Formación Profesional",
    description:
      "Integra masaje, temperatura, aromas y elementos botánicos mediante la preparación y aplicación profesional de pindas herbales en protocolos corporales.",
  },
  {
    slug: "perfeccionamiento-masaje",
    title: "Perfeccionamiento en Técnicas de Masaje",
    duration: "4 días",
    pillarNum: "02",
    pillarTitle: "Perfeccionamiento",
    description:
      "Mejora maniobras, ergonomía, contacto, presión, ritmo, transiciones y fluidez para transformar una correcta ejecución en una experiencia profesional memorable.",
  },
  {
    slug: "perfeccionamiento-gua-sha",
    title: "Técnicas de Gua Sha",
    duration: "4 días",
    pillarNum: "02",
    pillarTitle: "Perfeccionamiento",
    description:
      "Perfecciona precisión, manejo y secuencias faciales y corporales en profesionales que ya utilizan herramientas Gua Sha.",
  },
  {
    slug: "perfeccionamiento-reflexologia-facial",
    title: "Reflexología y Masaje Facial",
    duration: "4 días",
    pillarNum: "02",
    pillarTitle: "Perfeccionamiento",
    description:
      "Entrenamiento intensivo para elevar destreza manual, precisión, secuencias y fluidez en rostro y pies.",
  },
  {
    slug: "perfeccionamiento-geotermoterapia",
    title: "Geotermoterapia",
    duration: "4 días",
    pillarNum: "02",
    pillarTitle: "Perfeccionamiento",
    description:
      "Perfecciona manejo térmico, colocación, maniobras, seguridad y uso profesional de piedras calientes.",
  },
  {
    slug: "envolturas-andinas",
    title: "Envolturas Corporales Andinas",
    duration: "4 días",
    pillarNum: "02",
    pillarTitle: "Perfeccionamiento",
    description:
      "Desarrolla experiencias corporales inspiradas en recursos andinos, integrando técnica, ritual, identidad y experiencia sensorial.",
  },
  {
    slug: "valor-del-talento",
    title: "El Valor de tu Talento – Nivel I y II",
    duration: "4 días",
    pillarNum: "02",
    pillarTitle: "Perfeccionamiento",
    description:
      "Ayuda al profesional a reconocer, estructurar, comunicar y rentabilizar el verdadero valor de su conocimiento, experiencia y propuesta.",
  },
];