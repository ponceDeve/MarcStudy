// Tutoriales guiados por el búho. Cada tutorial es una lista de pasos:
//   pose:    "saluda" | "habla" | "senala" | "celebra"
//   audio:   nombre del mp3 en public/sonidos/tutorial/ (sin .mp3); si falta, el paso va sin sonido
//   texto:   lo que dice el búho (debe ser único dentro de su tutorial)
//   destino: selector CSS del elemento real de la página que se resalta
//            (si no existe en pantalla, ese paso se salta solo)
//
// Reglas de contenido: ver LISTA_AUDIOS.md. Los textos son cortos porque se graban como audio.
export const TUTORIALES = {
  // ============================================================
  // INICIO (Mi Estudio)
  // ============================================================
  inicio: {
    titulo: "Pantalla de inicio",
    pasos: [
      {
        pose: "saluda",
        audio: "inicio-01",
        texto: "¡Hola! Soy el búho de MarcStudy. Te muestro la pantalla de inicio paso a paso.",
      },
      {
        pose: "senala",
        audio: "inicio-02",
        destino: ".topbar__brand",
        texto: "Aquí está tu perfil. Tócalo para cambiar tu nombre y tu foto.",
      },
      {
        pose: "senala",
        audio: "inicio-03",
        destino: ".topbar__search-bar",
        texto: "El buscador encuentra cursos y temas. También lo abres con la tecla B.",
      },
      {
        // Escritorio: la barra de botones. En celular está oculta y este paso se salta solo.
        pose: "habla",
        audio: "inicio-04",
        destino: ".topbar__nav",
        texto:
          "Pomodoro organiza tu estudio por tiempos. Repaso te muestra qué temas te toca repasar hoy.",
      },
      {
        // Celular: la barra no se ve y los botones están dentro de Menú. En escritorio se salta solo.
        pose: "habla",
        audio: "inicio-05",
        destino: ".topbar__hamburger",
        texto: "En Menú encuentras Pomodoro y Repaso.",
      },
      {
        pose: "senala",
        audio: "inicio-06",
        destino: ".ajustes-menu",
        texto:
          "En Ajustes activas la pantalla completa y la música, y abres este tutorial. En computadora, usa las teclas F y M.",
      },
      {
        pose: "senala",
        audio: "inicio-16",
        destino: '.topbar__nav a[title="Ver mi progreso"]',
        texto: "En Progreso ves tus estadísticas, y en Historial tus simulacros anteriores.",
      },
      {
        pose: "senala",
        audio: "inicio-07",
        destino: ".welcome-section__logros",
        texto: "Aquí ves cuántos temas has completado del total.",
      },
      {
        pose: "habla",
        audio: "inicio-08",
        destino: '.inicio-card__enlace',
        texto: "Este botón retoma tu última lectura. Si aún no abriste ningún tema, sirve para buscar uno.",
      },
      {
        pose: "senala",
        audio: "inicio-09",
        destino: '.inicio-card__cta',
        texto:
          "Rendir simulacro abre una ventana para escoger tu área. El examen dura 3 horas.",
      },
      {
        pose: "senala",
        audio: "inicio-10",
        destino: ".mi-estudio__recomendados",
        texto:
          "Estos son los temas recomendados de hoy, hasta tres cursos. Aparecen solo cuando hay recomendaciones.",
      },
      {
        pose: "senala",
        audio: "inicio-12",
        destino: ".welcome-section__curso",
        texto:
          "Cada curso muestra cuántos temas tiene, un trofeo con los temas hechos y una barra de progreso.",
      },
      {
        pose: "senala",
        audio: "inicio-13",
        destino: ".welcome-section__ver-temas",
        texto: "Ver temas abre el mapa del curso. Puedes entrar al tema que quieras.",
      },
      {
        pose: "senala",
        audio: "inicio-14",
        destino: ".welcome-section__empezar",
        texto:
          "Este botón cambia con tu avance: Empezar al comienzo, Continuar si ya avanzaste y Repasar cuando terminas el curso.",
      },
      {
        pose: "senala",
        audio: "inicio-11",
        destino: ".welcome-section__carousel-dots",
        texto:
          "Los cursos se agrupan en Letras, Ciencias y Matemática. Desliza o usa los puntos para cambiar de categoría.",
      },
      {
        pose: "senala",
        audio: "inicio-17",
        destino: '.app-footer__enlaces',
        texto: "Al final de la página puedes reportar un problema o enviar una consulta.",
      },
      {
        pose: "celebra",
        audio: "inicio-15",
        texto: "¡Listo! Ya conoces el inicio. Cuando quieras, abre Ajustes y toca Ver tutorial.",
      },
    ],
  },

  // ============================================================
  // POMODORO
  // ============================================================
  pomodoro: {
    titulo: "Pomodoro",
    pasos: [
      {
        pose: "saluda",
        audio: "pomodoro-01",
        texto: "¡Hola! Aquí estudias con el método Pomodoro: 25 minutos de estudio y 5 de descanso.",
      },
      {
        pose: "senala",
        audio: "pomodoro-11",
        destino: '.horario__day-tabs',
        texto: "Con estos botones cambias de día de la semana.",
      },
      {
        pose: "senala",
        audio: "pomodoro-02",
        destino: ".horario__timer-card",
        texto: "Este es tu reloj. Primero elige un curso de la lista y luego inicia el bloque.",
      },
      {
        pose: "senala",
        audio: "pomodoro-03",
        destino: ".horario__timer-controls",
        texto:
          "Iniciar empieza el reloj, Pausar lo detiene y la flecha circular lo reinicia. Se activan solo cuando corresponde.",
      },
      {
        pose: "senala",
        audio: "pomodoro-04",
        destino: ".horario__course-list",
        texto: "Estos son los cursos de hoy, tomados de tus temas recomendados. Cada uno muestra sus pomodoros hechos.",
      },
      {
        pose: "senala",
        audio: "pomodoro-05",
        destino: ".horario__rest-row",
        texto: "Si quieres descansar, elige aquí la duración del descanso, de 5 a 40 minutos.",
      },
      {
        // Escritorio. En celular la barra está oculta y el paso se salta solo.
        pose: "senala",
        audio: "pomodoro-07",
        destino: '.topbar__nav a[title="Ir a Mis Repasos"]',
        texto: "Con Repaso ves qué temas te toca repasar.",
      },
      {
        pose: "habla",
        audio: "pomodoro-08",
        texto:
          "Al terminar un bloque suena una alarma. Puedes apagarla y decidir si añades otro pomodoro a ese curso.",
      },
      {
        pose: "habla",
        audio: "pomodoro-09",
        texto: "Tu progreso se reinicia cada día. Y si cambias de pantalla, el reloj sigue corriendo.",
      },
      {
        pose: "celebra",
        audio: "pomodoro-10",
        texto: "¡Eso es todo! Elige un curso e inicia tu primer pomodoro.",
      },
    ],
  },

  // ============================================================
  // REPASO
  // ============================================================
  repaso: {
    titulo: "Repaso",
    pasos: [
      {
        pose: "saluda",
        audio: "repaso-01",
        texto: "¡Hola! Aquí repasas lo que ya estudiaste, justo cuando conviene.",
      },
      {
        pose: "senala",
        audio: "repaso-02",
        destino: ".repaso__tabs .repaso__tab:nth-child(1)",
        texto: "En Hoy aparecen los repasos que te tocan hoy.",
      },
      {
        pose: "senala",
        audio: "repaso-03",
        destino: ".repaso__tabs .repaso__tab:nth-child(2)",
        texto: "En Próximos ves los repasos de los días que vienen.",
      },
      {
        audio: "repaso-04",
        pose: "habla",
        destino: ".repaso__item",
        texto: "Cada tarjeta es un repaso de un tema. Si ya pasó su día, dice Vencido.",
      },
      {
        pose: "senala",
        audio: "repaso-05",
        destino: ".repaso__item-link",
        texto: "Repasar abre el tema para que lo estudies de nuevo.",
      },
      {
        pose: "senala",
        audio: "repaso-06",
        destino: ".repaso__check",
        texto: "Cuando termines, marca el check. Se activa solo después de pulsar Repasar.",
      },
      {
        audio: "repaso-07",
        pose: "senala",
        destino: ".repaso__trash",
        texto: "La papelera elimina el repaso, pero antes te pedirá confirmar.",
      },
      {
        // Solo existe cuando no hay repasos para hoy; si los hay, se salta solo.
        pose: "habla",
        audio: "repaso-08",
        destino: ".repaso__empty",
        texto: "Si hoy no te toca repasar nada, verás este mensaje.",
      },
      {
        // Escritorio. En celular la barra está oculta y el paso se salta solo.
        pose: "senala",
        audio: "repaso-09",
        destino: '.topbar__nav a[title="Ir al Pomodoro"]',
        texto: "Y con Pomodoro vuelves a organizar tu estudio por tiempos.",
      },
      {
        pose: "celebra",
        audio: "repaso-10",
        texto: "¡Listo! Repasar a tiempo te ayuda a recordar más.",
      },
    ],
  },

  // ============================================================
  // INGLÉS
  // ============================================================
  ingles: {
    titulo: "Inglés",
    pasos: [
      {
        pose: "saluda",
        audio: "ingles-01",
        texto: "¡Hola! Aquí aprendes inglés por niveles.",
      },
      {
        pose: "senala",
        audio: "ingles-02",
        destino: ".levels-map",
        texto: "Este es el mapa de niveles. Cada número es un nivel, y se abre cuando completas el anterior.",
      },
      {
        pose: "senala",
        audio: "ingles-03",
        destino: ".level-cell:not(.level-cell--empty):not(.level-cell--bloqueado) .level-btn",
        texto: "Toca un nivel disponible para entrar a sus sesiones.",
      },
      {
        // Solo existe si hay niveles bloqueados; si no, se salta solo.
        pose: "senala",
        audio: "ingles-04",
        destino: ".level-cell--bloqueado .level-btn",
        texto: "El candado indica un nivel bloqueado. Completa el anterior para abrirlo.",
      },
      {
        pose: "habla",
        audio: "ingles-05",
        texto:
          "Cada sesión empieza con teoría y sigue con ejercicios, como elegir, escribir u ordenar palabras. Lo que falles se repite al final.",
      },
      {
        pose: "celebra",
        audio: "ingles-06",
        texto: "¡Eso es todo! Elige tu primer nivel y empieza a practicar.",
      },
    ],
  },

  // ============================================================
  // SIMULACRO: RESULTADOS
  // El header (y su botón Tutorial) solo aparece en /examen cuando el
  // simulacro ya terminó, así que este tutorial explica los resultados.
  // ============================================================
  examen: {
    titulo: "Resultados del simulacro",
    pasos: [
      {
        pose: "saluda",
        audio: "examen-01",
        texto: "¡Hola! Te explico los resultados de tu simulacro.",
      },
      {
        pose: "senala",
        audio: "examen-02",
        destino: ".resultados-examen__puntaje",
        texto:
          "Este es tu puntaje total. Cada acierto suma 20, cada error resta 1,125 y las preguntas en blanco no cuentan.",
      },
      {
        pose: "senala",
        audio: "examen-03",
        destino: ".resultados-examen__subtitulo",
        texto: "Aquí ves tu área y cuántas respuestas correctas tuviste.",
      },
      {
        pose: "senala",
        audio: "examen-04",
        destino: ".resultados-examen__bloque-header",
        texto: "Aquí revisas tu resultado curso por curso, con los puntos que obtuviste en cada uno.",
      },
      {
        pose: "senala",
        audio: "examen-05",
        destino: ".resultados-examen__lista",
        texto: "Toca una pregunta para ver tu respuesta y su explicación.",
      },
      {
        pose: "celebra",
        audio: "examen-06",
        texto: "¡Eso es todo! Para rendir otro simulacro, vuelve al inicio y pulsa Rendir simulacro.",
      },
    ],
  },

  // ============================================================
  // INGLÉS · DENTRO DE UN NIVEL (sesiones)
  // InglesPage pasa section="inglesNivel" al AppHeader mientras hay un nivel abierto.
  // Los pasos de teoría se saltan solos en las sesiones sin teoría (Evaluación, Repaso, Texto).
  // ============================================================
  inglesNivel: {
    titulo: "Sesiones de inglés",
    pasos: [
      {
        pose: "saluda",
        audio: "ingles-nivel-01",
        texto: "¡Hola! Te explico cómo funciona una sesión de inglés.",
      },
      {
        pose: "senala",
        audio: "ingles-nivel-02",
        destino: ".niv__cab",
        texto: "Aquí ves tu nivel y en qué sesión vas. La flecha te devuelve al mapa de niveles.",
      },
      {
        pose: "senala",
        audio: "ingles-nivel-03",
        destino: ".niv__barra",
        texto: "Esta barra muestra cuánto llevas avanzado del nivel.",
      },
      {
        // Solo en sesiones con teoría y antes de empezar los ejercicios.
        pose: "senala",
        audio: "ingles-nivel-04",
        destino: ".ses__teoria-arcade",
        texto: "Cada sesión empieza con una teoría corta. Léela con calma antes de practicar.",
      },
      {
        // Solo si la teoría tiene ejemplos, o si el ejercicio tiene audio.
        pose: "senala",
        audio: "ingles-nivel-05",
        destino: ".ing-audio",
        texto: "El altavoz reproduce la frase en inglés. Usa la voz de tu navegador.",
      },
      {
        // Solo mientras se ve la teoría.
        pose: "senala",
        audio: "ingles-nivel-06",
        destino: ".teoria-nav-botones",
        texto:
          "Con las flechas pasas a la sesión anterior o a la siguiente. El mando del centro empieza los ejercicios.",
      },
      {
        pose: "habla",
        audio: "ingles-nivel-07",
        texto:
          "En los ejercicios eliges, escribes, ordenas palabras, emparejas o escuchas un dictado. Antes hay una breve cuenta regresiva.",
      },
      {
        pose: "habla",
        audio: "ingles-nivel-08",
        texto:
          "Lo que falles se repite al final. Si dominas la sesión, pasas a la siguiente o terminas el nivel; si no, la repites.",
      },
      {
        pose: "celebra",
        audio: "ingles-nivel-09",
        texto: "¡Listo! Practica sesión a sesión y avanza a tu ritmo.",
      },
    ],
  },

  // ============================================================
  // SIMULACRO · EXAMEN EN CURSO
  // Se abre con el botón «?» de la barra superior de ExamenPage (esa pantalla no usa AppHeader).
  // ¡Ojo! El reloj del examen NO se pausa mientras el tutorial está abierto.
  // ============================================================
  simulacro: {
    titulo: "Cómo rendir el simulacro",
    pasos: [
      {
        pose: "saluda",
        audio: "simulacro-01",
        texto: "¡Hola! Te explico cómo se rinde el simulacro. Ojo: el reloj del examen sigue corriendo mientras me escuchas.",
      },
      {
        pose: "senala",
        audio: "simulacro-02",
        destino: ".examen-page__topbar",
        texto: "Arriba está el reloj: tienes 3 horas. Se oculta a los pocos segundos; tócalo para verlo otra vez.",
      },
      {
        pose: "senala",
        audio: "simulacro-03",
        destino: ".selector-busqueda",
        texto: "Aquí cambias de curso. Puedes buscarlo por su nombre.",
      },
      {
        pose: "habla",
        audio: "simulacro-04",
        texto:
          "Marca tu respuesta en cada pregunta; puedes cambiarla hasta entregar. Cada acierto suma 20, cada error resta 1,125 y en blanco no resta.",
      },
      {
        pose: "senala",
        audio: "simulacro-05",
        destino: ".examen-page__nav-preguntas",
        texto: "Ant. y Sig. te llevan al curso anterior o al siguiente. En computadora también sirven las flechas del teclado.",
      },
      {
        pose: "senala",
        audio: "simulacro-06",
        destino: ".examen-page__entregar-btn",
        texto: "Cuando termines, pulsa Entregar examen y confirma. Si se acaba el tiempo, el examen se entrega solo.",
      },
      {
        pose: "habla",
        audio: "simulacro-07",
        texto: "Tu avance se guarda: si recargas la página, puedes seguir donde estabas.",
      },
      {
        pose: "celebra",
        audio: "simulacro-08",
        texto: "¡Listo! Ya sabes cómo funciona. Cierra esta ventana y sigue con tu examen.",
      },
    ],
  },

  // ============================================================
  // FASE 2 · PANTALLAS DE ESTUDIO DE MI ESTUDIO
  // Se abren desde Ajustes > Ver tutorial de la barra superior (TopBar).
  // ============================================================

  // ---------- Teoría del tema ----------
  teoria: {
    titulo: "Teoría del tema",
    pasos: [
      {
        pose: "saluda",
        audio: "teoria-01",
        texto: "¡Hola! Te explico cómo estudiar un tema: lees la teoría, practicas y luego lo completas.",
      },
      {
        pose: "senala",
        audio: "teoria-02",
        destino: ".topbar__title-btn",
        texto: "Toca el nombre del tema para abrir el mapa de temas de este curso.",
      },
      {
        pose: "senala",
        audio: "teoria-03",
        destino: ".teoria-etiqueta",
        texto: "Cada tema se divide en secciones. Aquí ves el título de la sección que estás leyendo.",
      },
      {
        pose: "senala",
        audio: "teoria-04",
        destino: ".teoria-etiqueta-checkbox",
        texto: "Marca la casilla de cada punto cuando lo hayas entendido. Así avanzas hacia completar el tema.",
      },
      {
        pose: "senala",
        audio: "teoria-14",
        destino: '.teoria-explicacion-extra',
        texto: "Debajo de cada punto está su explicación. Léela junto con el texto.",
      },
      {
        // Solo si el punto visible tiene palabras del glosario.
        pose: "senala",
        audio: "teoria-05",
        destino: ".glossary-term",
        texto: "Algunas palabras tienen glosario: tócalas para ver su definición.",
      },
      {
        // Solo si el punto tiene preguntas propias.
        pose: "senala",
        audio: "teoria-06",
        destino: ".teoria-punto__juego",
        texto: "El mando de cada punto abre las preguntas de ese texto.",
      },
      {
        pose: "senala",
        audio: "teoria-07",
        destino: ".teoria-nav-botones",
        texto:
          "Con las flechas cambias de sección; en computadora también sirve el teclado. El mando del centro abre las preguntas de la sección.",
      },
      {
        pose: "senala",
        audio: "teoria-08",
        destino: ".teoria-buscador-flotante",
        texto: "Este botón abre un buscador para encontrar cualquier punto dentro del tema.",
      },
      {
        pose: "senala",
        audio: "teoria-09",
        destino: ".teoria-boton-examen:not(.teoria-boton-completar)",
        texto: "Examen te pone a prueba con las preguntas del tema. Si el tema no tiene preguntas, estará bloqueado.",
      },
      {
        pose: "senala",
        audio: "teoria-10",
        destino: ".teoria-boton-completar",
        texto:
          "Completar se activa cuando marcas todos los puntos de teoría, sin contar la sección Ejercicios.",
      },
      {
        pose: "senala",
        audio: "teoria-15",
        destino: '.exercises-section',
        texto: "En Práctica de Ejercicios resuelves los ejercicios del tema, solo o en multijugador con otra persona.",
      },
      {
        // Escritorio. En celular la barra está oculta y este paso se salta solo.
        pose: "habla",
        audio: "teoria-11",
        destino: ".topbar__nav",
        texto: "Desde la barra vuelves a Inicio, buscas otro tema o vas a Repaso y Pomodoro.",
      },
      {
        // Celular. En escritorio se salta solo.
        pose: "habla",
        audio: "teoria-12",
        destino: ".topbar__hamburger",
        texto: "En Menú vuelves a Inicio, buscas otro tema o vas a Repaso y Pomodoro.",
      },
      {
        pose: "celebra",
        audio: "teoria-13",
        texto: "¡Listo! Lee, marca, practica y completa. Cuando quieras, abre Ajustes y toca Ver tutorial.",
      },
    ],
  },

  // ---------- Práctica con preguntas ----------
  practica: {
    titulo: "Práctica con preguntas",
    pasos: [
      {
        pose: "saluda",
        audio: "practica-01",
        texto: "¡Hola! Aquí practicas con preguntas del tema y ves al instante si acertaste.",
      },
      {
        pose: "senala",
        audio: "practica-02",
        destino: ".hud__progress-value",
        texto: "Aquí ves en qué pregunta vas y cuántas hay en total.",
      },
      {
        pose: "senala",
        audio: "practica-03",
        destino: ".hud__vidas",
        texto: "Tienes cinco vidas. Cada error te quita una. Si se acaban, vuelves a la teoría y pierdes el avance de la práctica.",
      },
      {
        pose: "senala",
        audio: "practica-04",
        destino: ".question-card__q",
        texto: "Lee la pregunta y elige tu respuesta. Puede ser de opción múltiple, verdadero o falso, completar o relacionar.",
      },
      {
        pose: "habla",
        audio: "practica-05",
        texto: "Al responder, la app te dice en voz alta si acertaste y muestra una explicación.",
      },
      {
        pose: "habla",
        audio: "practica-06",
        texto: "En computadora, Enter pasa a la siguiente pregunta si acertaste, o te deja reintentar si fallaste.",
      },
      {
        pose: "senala",
        audio: "practica-07",
        destino: ".hud__rendirse-btn",
        texto: "La bandera te deja rendirte para ver la respuesta. No te quita ninguna vida.",
      },
      {
        pose: "celebra",
        audio: "practica-08",
        texto: "¡Eso es todo! Practica con calma: cada error también te enseña.",
      },
    ],
  },

  // ---------- Examen del tema ----------
  examenTema: {
    titulo: "Examen del tema",
    pasos: [
      {
        pose: "saluda",
        audio: "examen-tema-01",
        texto: "¡Hola! En el examen del tema respondes todas las preguntas y ves tu resultado al entregarlo.",
      },
      {
        pose: "senala",
        audio: "examen-tema-02",
        destino: ".hud__progress-value",
        texto: "Aquí ves en qué pregunta vas y cuántas hay en total.",
      },
      {
        pose: "senala",
        audio: "examen-tema-03",
        destino: ".question-card__q",
        texto: "Lee la pregunta y responde. Aquí no hay vidas, así que puedes tomarte tu tiempo.",
      },
      {
        pose: "senala",
        audio: "examen-tema-04",
        destino: ".examen-page__nav-preguntas",
        texto: "Con Ant. y Sig. te mueves entre preguntas. En computadora también puedes usar las flechas del teclado.",
      },
      {
        pose: "senala",
        audio: "examen-tema-05",
        destino: ".examen-page__entregar-btn",
        texto: "Cuando termines, pulsa Entregar examen. Te pedirá confirmar antes de enviarlo.",
      },
      {
        pose: "habla",
        audio: "examen-tema-06",
        texto: "Al entregar verás tus resultados por sección, con estrellas.",
      },
      {
        pose: "celebra",
        audio: "examen-tema-07",
        texto: "¡Eso es todo! Respira, confía en lo que estudiaste y empieza.",
      },
    ],
  },
  // ============================================================
  // POMODORO · DENTRO DE UN CURSO
  // Se usa cuando Horario tiene un curso abierto (section="pomodoroCurso").
  // ============================================================
  pomodoroCurso: {
    titulo: "Pomodoros del curso",
    pasos: [
      {
        audio: "pomodoro-curso-01",
        pose: "saluda",
        texto: "¡Hola! Estás dentro de un curso. Aquí controlas sus pomodoros.",
      },
      {
        audio: "pomodoro-curso-02",
        pose: "senala",
        destino: ".horario__btn-volver-tema",
        texto: "Si entraste desde un tema, este botón te regresa a él.",
      },
      {
        audio: "pomodoro-curso-03",
        pose: "senala",
        destino: ".horario__task-list",
        texto: "Cada fila es un pomodoro del curso. Se marcan a medida que los terminas.",
      },
      {
        audio: "pomodoro-curso-04",
        pose: "senala",
        destino: ".horario__reset-pomodoros-btn",
        texto: "Reiniciar borra los pomodoros de este curso. Te pedirá confirmar.",
      },
      {
        audio: "pomodoro-curso-05",
        pose: "senala",
        destino: ".horario__add-pomodoro-btn",
        texto: "El botón + añade otro pomodoro. Se activa cuando terminas los actuales.",
      },
      {
        audio: "pomodoro-curso-06",
        pose: "senala",
        destino: ".horario__course-complete-btn",
        texto: "El check marca el curso como completado. Te pedirá confirmar.",
      },
      {
        audio: "pomodoro-curso-07",
        pose: "senala",
        destino: ".horario__back-course",
        texto: "La flecha te devuelve a la lista de cursos.",
      },
      {
        audio: "pomodoro-curso-08",
        pose: "celebra",
        texto: "¡Listo! Elige un pomodoro y empieza.",
      },
    ],
  },

  // ============================================================
  // MAPA DE TEMAS (TopicsModal, se abre con el botón «?» del propio mapa)
  // Solo explica lo que se ve en el mapa.
  // ============================================================
  mapaTemas: {
    titulo: "Mapa de temas",
    pasos: [
      {
        audio: "mapa-temas-01",
        pose: "saluda",
        texto: "¡Hola! Aquí eliges el tema que quieres estudiar.",
      },
      {
        audio: "mapa-temas-02",
        pose: "senala",
        destino: ".levels-modal__search",
        texto: "Escribe aquí para buscar un tema por su nombre. Las coincidencias aparecen debajo.",
      },
      {
        audio: "mapa-temas-03",
        pose: "senala",
        destino: ".levels-nav",
        texto: "Las flechas y los números cambian de página para ver los demás temas.",
      },
      {
        audio: "mapa-temas-04",
        pose: "senala",
        destino: ".level-cell:not(.level-cell--empty):not(.level-cell--bloqueado) .level-btn",
        texto: "Toca un tema una vez para seleccionarlo. Si lo tocas otra vez, se abre.",
      },
      {
        audio: "mapa-temas-05",
        pose: "senala",
        destino: ".level-cell__estrellas",
        texto: "Las estrellas muestran tu avance en cada tema.",
      },
      {
        audio: "mapa-temas-07",
        pose: "senala",
        destino: ".levels-modal__volver",
        texto: "El tacho limpia la búsqueda y el tema elegido, y vuelve al mapa completo.",
      },
      {
        audio: "mapa-temas-08",
        pose: "senala",
        destino: ".levels-modal__cerrar",
        texto: "Cerrar cierra el mapa sin abrir ningún tema.",
      },
      {
        audio: "mapa-temas-09",
        pose: "celebra",
        texto: "¡Listo! Elige un tema y empieza a estudiar.",
      },
    ],
  },

  // ============================================================
  // MAPA DE TEMAS CON UN TEMA SELECCIONADO
  // Se abre con el botón «?» cuando ya hay un tema marcado en el mapa.
  // ============================================================
  mapaTemasTema: {
    titulo: "Tema seleccionado",
    pasos: [
      {
        audio: "mapa-temas-tema-01",
        pose: "saluda",
        texto: "¡Hola! Este es el tema que seleccionaste.",
      },
      {
        audio: "mapa-temas-tema-02",
        pose: "senala",
        destino: ".level-cell__nombre",
        texto: "El nombre del tema aparece en una burbuja sobre el tema marcado.",
      },
      {
        audio: "mapa-temas-tema-03",
        pose: "senala",
        destino: ".levels-modal__search",
        texto: "Esta caja busca dentro del tema. Escribe al menos 2 letras y pulsa Enter.",
      },
      {
        audio: "mapa-temas-tema-04",
        pose: "senala",
        destino: ".theory-search__dropdown",
        texto: "Cada resultado muestra su sección y un fragmento con la palabra resaltada. Tócalo para abrir el tema en ese punto.",
      },
      {
        audio: "mapa-temas-tema-05",
        pose: "senala",
        destino: ".levels-modal__search",
        texto: "Si la palabra no está en el tema, puede aparecer el punto más parecido en significado. Si no hay nada parecido, dice que no hay coincidencias.",
      },
      {
        audio: "mapa-temas-tema-06",
        pose: "senala",
        destino: ".level-btn.is-armado",
        texto: "El tema seleccionado queda marcado. Si lo tocas otra vez, se abre.",
      },
      {
        audio: "mapa-temas-tema-07",
        pose: "senala",
        destino: ".levels-modal__volver",
        texto: "El tacho quita la selección y vuelve a buscar temas en el mapa.",
      },
      {
        audio: "mapa-temas-tema-08",
        pose: "celebra",
        texto: "¡Listo! Busca dentro del tema o tócalo otra vez para abrirlo.",
      },
    ],
  },

  // ============================================================
  // PERFIL (modal "Editar nombre")
  // Se abre con el botón «?» del propio modal. Solo explica lo que se ve en el modal.
  // Los pasos no tienen audio todavía: se leen en texto.
  // ============================================================
  perfil: {
    titulo: "Tu perfil",
    pasos: [
      {
        audio: "perfil-01",
        pose: "saluda",
        texto: "¡Hola! Aquí cambias tu nombre y tu foto.",
      },
      {
        audio: "perfil-02",
        pose: "senala",
        destino: ".editar-nombre-foto",
        texto: "Toca la foto para elegir una imagen. Si quieres quitarla, usa Quitar foto.",
      },
      {
        audio: "perfil-03",
        pose: "senala",
        destino: ".welcome-input",
        texto: "Escribe tu nombre. Solo letras, hasta 15.",
      },
      {
        pose: "senala",
        audio: "perfil-07",
        destino: '.editar-nombre-card .btn-google, .editar-nombre-card .cuenta-conectada',
        texto: "Aquí vinculas tu cuenta de Google para guardar tu progreso.",
      },
      {
        audio: "perfil-04",
        pose: "senala",
        destino: ".editar-nombre-card .is-back",
        texto: "Cancelar cierra sin guardar los cambios.",
      },
      {
        audio: "perfil-05",
        pose: "senala",
        destino: ".editar-nombre-card .is-next",
        texto: "Guardar aplica los cambios. Para guardar, el nombre no puede estar vacío.",
      },
      {
        audio: "perfil-06",
        pose: "celebra",
        texto: "¡Listo! Cuando termines, pulsa Guardar.",
      },
    ],
  },
  // ============================================================
  // FASE 3 · Progreso, Historial, Licencia, Resultados del tema y Duelo.
  // Sin audio todavía: se leen en texto.
  // ============================================================
  progreso: {
    titulo: "Mi progreso",
    pasos: [
      {
        audio: "progreso-01",
        pose: "saluda",
        texto: "¡Hola! Aquí ves cómo va tu estudio.",
      },
      {
        audio: "progreso-02",
        pose: "senala",
        destino: '.progreso__datos',
        texto: "Este resumen muestra lo estudiado hoy, tus días seguidos, temas, repasos y tu mejor simulacro.",
      },
      {
        audio: "progreso-03",
        pose: "senala",
        destino: '.progreso__semana',
        texto: "Las barras muestran tu tiempo de los últimos 7 días. Solo cuentan los pomodoros terminados.",
      },
      {
        audio: "progreso-04",
        pose: "senala",
        destino: '.progreso__bloque:nth-of-type(1)',
        texto: "Aquí ves cuántos temas completaste en cada curso.",
      },
      {
        pose: "senala",
        audio: "progreso-08",
        destino: '.progreso__bloque:nth-of-type(2)',
        texto: "Este gráfico muestra cómo evolucionan tus puntajes en los simulacros.",
      },
      {
        audio: "progreso-05",
        pose: "senala",
        destino: '.progreso__panel:nth-of-type(3)',
        texto: "Aquí se ven los recordatorios de repaso. En Android eliges las horas; en Windows son fijas.",
      },
      {
        audio: "progreso-06",
        pose: "senala",
        destino: '.progreso__panel:nth-of-type(4) .progreso__acciones',
        texto: "Exportar crea un archivo con tu progreso. Importar lo carga y reemplaza el de este equipo. La licencia no se copia.",
      },
      {
        audio: "progreso-07",
        pose: "celebra",
        texto: "¡Listo! Vuelve cuando quieras para ver cuánto avanzaste.",
      },
    ],
  },

  historial: {
    titulo: "Historial de simulacros",
    pasos: [
      {
        audio: "historial-01",
        pose: "saluda",
        texto: "¡Hola! Aquí se guardan tus simulacros entregados.",
      },
      {
        audio: "historial-02",
        pose: "habla",
        destino: '.historial__vacio',
        texto: "Todavía no hay intentos. Entrega un simulacro y aparecerá aquí.",
      },
      {
        audio: "historial-03",
        pose: "senala",
        destino: '.historial__item',
        texto: "Cada tarjeta es un intento, con su área y su fecha.",
      },
      {
        audio: "historial-04",
        pose: "senala",
        destino: '.historial__puntaje',
        texto: "Este es el puntaje que obtuviste.",
      },
      {
        audio: "historial-05",
        pose: "senala",
        destino: '.historial__resumen',
        texto: "Aquí ves cuántas fueron correctas, incorrectas y en blanco.",
      },
      {
        audio: "historial-06",
        pose: "senala",
        destino: '.historial__item summary',
        texto: "Toca Ver por curso para saber en cuáles te fue mejor.",
      },
      {
        audio: "historial-07",
        pose: "celebra",
        texto: "¡Eso es todo! Compara tus intentos y refuerza lo que más te cueste.",
      },
    ],
  },

  licencia: {
    titulo: "Licencia",
    pasos: [
      {
        audio: "licencia-01",
        pose: "saluda",
        texto: "¡Hola! Aquí conoces lo que trae la app de MarcStudy.",
      },
      {
        audio: "licencia-02",
        pose: "senala",
        destino: '.licencia__intro',
        texto: "Aquí ves qué es la app y cuánto cuesta.",
      },
      {
        audio: "licencia-03",
        pose: "senala",
        destino: '.licencia__grid',
        texto: "Estas son las funciones que incluye.",
      },
      {
        audio: "licencia-04",
        pose: "senala",
        destino: '.licencia__gratis',
        texto: "Y esto sigue siendo gratis para todos.",
      },
      {
        audio: "licencia-05",
        pose: "senala",
        destino: '.licencia__botones',
        texto: "Este botón abre la app en Microsoft Store. Antes verás una confirmación.",
      },
      {
        audio: "licencia-06",
        pose: "celebra",
        texto: "¡Listo! Decide con calma.",
      },
    ],
  },

  resultadosTema: {
    titulo: "Resultados del tema",
    pasos: [
      {
        audio: "resultados-tema-01",
        pose: "saluda",
        texto: "¡Hola! Te explico el resultado de tu examen del tema.",
      },
      {
        audio: "resultados-tema-02",
        pose: "senala",
        destino: '.resultados-examen__marcador-texto',
        texto: "Aquí ves tu resultado general.",
      },
      {
        audio: "resultados-tema-03",
        pose: "senala",
        destino: '.resultados-examen__marcador .level-cell__estrellas',
        texto: "Las estrellas resumen qué tan bien te fue.",
      },
      {
        audio: "resultados-tema-04",
        pose: "senala",
        destino: '.resultados-examen__bloque-header',
        texto: "Las preguntas se agrupan por sección, cada una con su puntaje.",
      },
      {
        audio: "resultados-tema-05",
        pose: "senala",
        destino: '.resultados-examen__lista',
        texto: "Toca una pregunta para ver tu respuesta y la explicación.",
      },
      {
        audio: "resultados-tema-06",
        pose: "senala",
        destino: '.topbar__volver-btn',
        texto: "Con este botón regresas a la teoría.",
      },
      {
        audio: "resultados-tema-07",
        pose: "celebra",
        texto: "¡Listo! Revisa tus errores y vuelve a intentarlo.",
      },
    ],
  },

  duelo: {
    titulo: "Duelo",
    pasos: [
      {
        audio: "duelo-01",
        pose: "saluda",
        texto: "¡Hola! Te explico cómo funciona el duelo.",
      },
      {
        audio: "duelo-02",
        pose: "senala",
        destino: '.duelo-btn--solo',
        texto: "Con Solo practicas las preguntas por tu cuenta.",
      },
      {
        audio: "duelo-03",
        pose: "senala",
        destino: '.duelo-btn--multi',
        texto: "Multijugador te deja retar a otra persona.",
      },
      {
        audio: "duelo-04",
        pose: "senala",
        destino: '.duelo-input',
        texto: "Escribe aquí el código de 6 letras que te pasaron y pulsa Entrar.",
      },
      {
        audio: "duelo-05",
        pose: "senala",
        destino: '.duelo-codigo',
        texto: "Este es el código de tu sala. Tócalo para copiarlo y envíaselo a tu rival.",
      },
      {
        audio: "duelo-06",
        pose: "senala",
        destino: '.duelo-lobby',
        texto: "Aquí aparecen los dos jugadores. El creador empieza cuando el rival ya entró.",
      },
      {
        audio: "duelo-07",
        pose: "habla",
        texto: "En la partida, ambos responden las mismas preguntas contra el reloj. Puedes cambiar respuestas hasta enviarlas.",
      },
      {
        audio: "duelo-08",
        pose: "celebra",
        texto: "¡Listo! Que gane quien más haya estudiado.",
      },
    ],
  },
};

// Qué tutorial corresponde a cada sección del AppHeader.
// Al agregar un tutorial nuevo, se suma aquí y el botón aparece solo.
const TUTORIAL_POR_SECCION = {
  inicio: "inicio",
  pomodoro: "pomodoro",
  pomodoroCurso: "pomodoroCurso",
  repaso: "repaso",
  ingles: "ingles",
  // InglesPage usa "inglesNivel" cuando hay un nivel abierto.
  inglesNivel: "inglesNivel",
  examen: "examen",
  progreso: "progreso",
  historial: "historial",
  licencia: "licencia",
};

export function tutorialDeSeccion(section) {
  return TUTORIAL_POR_SECCION[section] || null;
}

// Fase 2: qué tutorial corresponde a cada etapa de las pantallas de estudio de Mi Estudio.
// Son los valores del prop `stage` que MiEstudioPage le pasa a TopBar.
// "results" son los resultados del examen del tema.
const TUTORIAL_POR_ETAPA = {
  theory: "teoria",
  question: "practica",
  exam: "examenTema",
  results: "resultadosTema",
};

export function tutorialDeEtapa(stage) {
  return TUTORIAL_POR_ETAPA[stage] || null;
}