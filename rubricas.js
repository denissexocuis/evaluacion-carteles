// =====================================================================
//  RÚBRICAS
//  Aquí se definen las rúbricas. La página las dibuja solas.
//
//  - titulo / subtitulo: lo que aparece arriba al entrar.
//  - nodo: dónde se guardan en Firebase (NO lo cambies si ya hay calificaciones).
//  - comentarios: true = aparece la caja de comentarios; false = no aparece.
//  - niveles: columnas de la rúbrica y qué porcentaje del máximo vale cada una.
//  - secciones > criterios: nombre, max (puntos), subtemas (lista)
//    y descripciones (una por nivel, en el mismo orden que "niveles").
//
//  El puntaje máximo se calcula solo (suma de los "max").
// =====================================================================

const RUBRICAS = {
    "exposicion": {
        "titulo": "Presentación final del proyecto",
        "subtitulo": "[Fecha del evento]",
        "nodo": "evaluaciones",
        "comentarios": true,
        "niveles": [
            {
                "nombre": "Excelente",
                "factor": 1
            },
            {
                "nombre": "Bueno",
                "factor": 0.75
            },
            {
                "nombre": "Regular",
                "factor": 0.5
            },
            {
                "nombre": "Insuficiente",
                "factor": 0.25
            },
            {
                "nombre": "No presenta",
                "factor": 0
            }
        ],
        "secciones": [
            {
                "nombre": "Parte técnica",
                "criterios": [
                    {
                        "nombre": "Planteamiento de la idea",
                        "max": 3,
                        "subtemas": [
                            "Transmitió la problemática.",
                            "La solución propuesta responde a la problemática.",
                            "Se identifica la propuesta de valor."
                        ],
                        "descripciones": [
                            "El equipo transmitió claramente la problemática, la solución responde directamente a ella y se identifica con claridad la propuesta de valor.",
                            "Cumple con dos de los tres aspectos; el otro se presenta a medias (por ejemplo, la problemática se entiende pero la propuesta de valor no queda del todo clara).",
                            "La problemática se transmite a medias, la relación con la solución no es clara o la propuesta de valor es confusa.",
                            "No se transmite la problemática ni se identifica una propuesta de valor.",
                            "No presentó el planteamiento de la idea."
                        ]
                    },
                    {
                        "nombre": "Estudio de mercado",
                        "max": 3,
                        "subtemas": [
                            "Identifica al cliente o mercado meta.",
                            "Analiza la competencia o las alternativas que ya existen.",
                            "Sustenta la demanda con datos (encuestas, estadísticas, tamaño de mercado).",
                            "El estudio es convincente y está bien definido."
                        ],
                        "descripciones": [
                            "Definió claramente su mercado meta, analizó la competencia y sustentó la demanda con datos confiables; el estudio es convincente y está bien definido.",
                            "Definió su mercado meta y su competencia, pero los datos que sustentan la demanda son pocos o poco confiables.",
                            "El mercado meta es muy general, no analizó la competencia o casi no presenta datos.",
                            "Solo menciona a quién va dirigido el proyecto, sin datos ni análisis.",
                            "No presentó estudio de mercado."
                        ]
                    },
                    {
                        "nombre": "Prototipo",
                        "max": 8,
                        "subtemas": [
                            "Presentación física, en vivo.",
                            "Es viable.",
                            "Demuestra bien el diseño y el diseño es adecuado.",
                            "Cumplió con todos los parámetros en la demostración."
                        ],
                        "descripciones": [
                            "Presentó el prototipo físico funcionando en vivo; es viable, el diseño es adecuado y se demuestra bien, y cumplió con todos los parámetros en la demostración.",
                            "Presentó el prototipo en vivo y es viable, pero el diseño tiene detalles por mejorar o no cumplió con algún parámetro en la demostración.",
                            "El prototipo está incompleto o solo se mostró en video o simulación; su viabilidad o su diseño son dudosos y cumplió con pocos parámetros.",
                            "Solo mostró imágenes o el concepto; no demostró el funcionamiento ni la viabilidad del diseño.",
                            "No presentó prototipo."
                        ]
                    },
                    {
                        "nombre": "Organizacional",
                        "max": 4,
                        "subtemas": [
                            "Mostró las actividades a realizar en un diagrama de Gantt.",
                            "Identificó la ruta crítica del proyecto."
                        ],
                        "descripciones": [
                            "Mostró todas las actividades en un diagrama de Gantt completo y realista, e identificó y explicó la ruta crítica.",
                            "Mostró las actividades en el Gantt, pero la ruta crítica solo se menciona o no está bien identificada.",
                            "El Gantt está incompleto o es poco realista, y no identificó la ruta crítica.",
                            "Solo enlistó actividades, sin diagrama de Gantt ni ruta crítica.",
                            "No presentó la parte organizacional."
                        ]
                    },
                    {
                        "nombre": "Financiera",
                        "max": 8,
                        "subtemas": [
                            "Presenta la inversión inicial.",
                            "Presenta los flujos de efectivo (cómo obtiene la ganancia).",
                            "Indica en qué tiempo recupera la inversión.",
                            "El proyecto es sostenible y el estudio financiero es factible."
                        ],
                        "descripciones": [
                            "Presentó la inversión inicial, los flujos de efectivo y cómo obtiene la ganancia, y en qué tiempo recupera la inversión; el estudio es factible y el proyecto es sostenible.",
                            "Presentó la inversión, los flujos y la recuperación, pero algunos números o supuestos no están bien justificados.",
                            "Le falta alguno de los elementos (inversión, flujos o recuperación) o el estudio no es factible tal como se planteó.",
                            "Solo mencionó costos aislados; no se puede saber si el proyecto es sostenible.",
                            "No presentó el estudio financiero."
                        ]
                    },
                    {
                        "nombre": "Ambiental",
                        "max": 3,
                        "subtemas": [
                            "Considera las normativas ambientales aplicables.",
                            "Considera derechos de autor / propiedad intelectual o normativa universitaria."
                        ],
                        "descripciones": [
                            "Identificó las normativas ambientales que aplican a su proyecto y consideró los derechos de autor, la propiedad intelectual o la normativa universitaria.",
                            "Consideró solo uno de los dos aspectos, o ambos de forma muy general.",
                            "Mencionó el tema, pero sin relacionarlo con su proyecto.",
                            "La información es incorrecta o no aplica al proyecto.",
                            "No abordó el tema."
                        ]
                    }
                ]
            },
            {
                "nombre": "Habilidades blandas y presentación",
                "criterios": [
                    {
                        "nombre": "Habilidades blandas",
                        "max": 6,
                        "subtemas": [
                            "Expresión corporal (postura, contacto visual, voz).",
                            "Manejo del tiempo.",
                            "Motivación: transmitieron bien la idea y con entusiasmo."
                        ],
                        "descripciones": [
                            "Tuvieron buena expresión corporal (postura segura, contacto visual, voz clara), terminaron dentro del tiempo y transmitieron la idea con entusiasmo y convicción.",
                            "Cumplen con dos de los tres aspectos; en el otro hay detalles (nervios, se pasaron un poco del tiempo o transmitieron poco entusiasmo).",
                            "Leyeron mucho, tuvieron poco contacto visual, se excedieron del tiempo o transmitieron poco interés.",
                            "Se les dificultó comunicar las ideas, no terminaron en tiempo y no transmitieron interés.",
                            "No expusieron."
                        ]
                    },
                    {
                        "nombre": "Diapositivas",
                        "max": 3,
                        "subtemas": [
                            "El texto es legible y en cantidad adecuada.",
                            "Las imágenes son claras y se entienden."
                        ],
                        "descripciones": [
                            "Las diapositivas tienen poco texto y legible, e imágenes claras que se entienden y apoyan la exposición.",
                            "Son adecuadas, aunque con algo de exceso de texto o alguna imagen poco clara.",
                            "Tienen mucho texto, letra pequeña o imágenes que no se entienden.",
                            "Son difíciles de leer o no corresponden con lo que se expone.",
                            "No usaron diapositivas."
                        ]
                    },
                    {
                        "nombre": "Presentación personal",
                        "max": 2,
                        "subtemas": [
                            "Vestimenta adecuada de todo el equipo."
                        ],
                        "descripciones": [
                            "Todo el equipo viste de forma formal, acorde a una presentación profesional.",
                            "La mayoría del equipo viste de forma adecuada.",
                            "Buena parte del equipo viste de forma informal.",
                            "La vestimenta no es apropiada para la presentación.",
                            "No cuidaron su presentación personal."
                        ]
                    }
                ]
            }
        ]
    },
    "documento": {
        "titulo": "Documento final del proyecto",
        "subtitulo": "Guía para el desarrollo del documento entregable de EP",
        "nodo": "evaluaciones_documento",
        "comentarios": false,
        "niveles": [
            {
                "nombre": "Excelente",
                "factor": 1
            },
            {
                "nombre": "Bueno",
                "factor": 0.75
            },
            {
                "nombre": "Regular",
                "factor": 0.5
            },
            {
                "nombre": "Insuficiente",
                "factor": 0.25
            },
            {
                "nombre": "No presenta",
                "factor": 0
            }
        ],
        "secciones": [
            {
                "nombre": "Presentación del documento",
                "criterios": [
                    {
                        "nombre": "Carátula, índice y formato",
                        "max": 0.3,
                        "subtemas": [
                            "Carátula: logo de la empresa y nombre del proyecto al inicio; integrantes (nombre y apellido), experiencia educativa, asesor y fecha; escudo de la universidad y de los centros de apoyo abajo.",
                            "Índice siguiendo la norma APA.",
                            "Buena ortografía, norma APA 7.ª edición y sin escribir todo en mayúsculas."
                        ],
                        "descripciones": [
                            "La carátula tiene todos los elementos en su lugar, el índice sigue la norma APA y el documento tiene buena ortografía y formato APA.",
                            "Presenta carátula e índice, pero faltan algunos datos o hay errores menores de ortografía o de formato.",
                            "A la carátula le faltan varios elementos, el índice no sigue la norma APA o hay errores frecuentes de ortografía.",
                            "La carátula o el índice están muy incompletos y no se cuidó la ortografía ni el formato.",
                            "No presenta carátula ni índice."
                        ]
                    }
                ]
            },
            {
                "nombre": "Contenido del proyecto",
                "criterios": [
                    {
                        "nombre": "Definición del proyecto",
                        "max": 1,
                        "subtemas": [
                            "Antecedentes (mínimo una cuartilla, con fuentes confiables y referenciadas).",
                            "Diagnóstico de la situación actual (apoyado en árbol de problemas o Ishikawa).",
                            "Justificación del proyecto.",
                            "Objetivo general y objetivos particulares (cortos, puntuales e iniciando con un verbo)."
                        ],
                        "descripciones": [
                            "Presenta antecedentes, diagnóstico y justificación completos, de mínimo una cuartilla cada uno y con fuentes referenciadas; usa árbol de problemas o Ishikawa, y los objetivos son claros, puntuales e inician con un verbo.",
                            "Presenta todos los apartados, pero alguno es breve, tiene pocas referencias o los objetivos no están bien redactados.",
                            "Falta alguno de los apartados, o son muy superficiales y sin referencias.",
                            "Solo presenta uno o dos apartados, sin análisis de la problemática.",
                            "No presenta la definición del proyecto."
                        ]
                    },
                    {
                        "nombre": "Estudio de mercado",
                        "max": 2.2,
                        "subtemas": [
                            "Demanda: focus group y cliente objetivo (mapa de empatía), análisis y comportamiento histórico de la demanda, encuestas primarias y secundarias tabuladas y graficadas.",
                            "Oferta: análisis de los competidores y tabla comparativa con sus características.",
                            "Propuesta de valor y producto: descripción, posicionamiento, canales de distribución, imagen y Business Model Canvas.",
                            "Precio: análisis de precios, costo promedio, gráfica de oferta y demanda y punto de equilibrio.",
                            "Macro y microlocalización: mapa con la empresa y sus competidores."
                        ],
                        "descripciones": [
                            "Analiza la demanda con encuestas tabuladas y graficadas, presenta la oferta con tabla comparativa, describe el producto y su propuesta de valor con el BMC, analiza el precio con punto de equilibrio e incluye el mapa de localización.",
                            "Presenta todos los apartados, pero alguno está incompleto (por ejemplo, sin gráfica de las encuestas o sin punto de equilibrio).",
                            "Faltan uno o dos apartados, o el análisis es superficial y sin datos.",
                            "Solo describe el producto o al cliente, sin análisis de oferta, demanda ni precio.",
                            "No presenta el estudio de mercado."
                        ]
                    },
                    {
                        "nombre": "Prototipo",
                        "max": 3,
                        "subtemas": [
                            "Describe las características que deberá tener el producto.",
                            "Muestra esquemáticamente sus funciones y su software.",
                            "Explica el diferenciador técnico con respecto a la competencia.",
                            "El prototipo es funcional y cumple las especificaciones técnicas."
                        ],
                        "descripciones": [
                            "Describe todas las características, muestra esquemáticamente las funciones y el software, explica el diferenciador técnico, y el prototipo es funcional y cumple las especificaciones.",
                            "El prototipo es funcional, pero la descripción técnica o el diferenciador están incompletos.",
                            "El prototipo funciona solo en parte o la descripción técnica es superficial.",
                            "Solo describe la idea del producto, sin esquemas ni un prototipo funcional.",
                            "No presenta el prototipo."
                        ]
                    },
                    {
                        "nombre": "Proceso, equipo e instalaciones",
                        "max": 1,
                        "subtemas": [
                            "Diagrama de flujo del proceso (construcción, diseño, instalación o servicio).",
                            "Material y maquinaria específicos (si es software: plataforma y procedimiento de uso).",
                            "Al menos dos cotizaciones, puestas en anexos y referenciadas.",
                            "Lay-out, plano arquitectónico acotado y plano de instalaciones (eléctrico o hidráulico si se requiere)."
                        ],
                        "descripciones": [
                            "Presenta el diagrama de flujo, especifica material y maquinaria, incluye al menos dos cotizaciones referenciadas y los planos y el lay-out que apliquen.",
                            "Presenta diagrama de flujo, material y cotizaciones, pero faltan planos o alguna especificación.",
                            "Falta el diagrama de flujo o las cotizaciones, o la información es muy general.",
                            "Solo enlista materiales, sin diagrama de flujo ni cotizaciones.",
                            "No presenta el estudio del proceso."
                        ]
                    },
                    {
                        "nombre": "Estudio financiero",
                        "max": 2,
                        "subtemas": [
                            "Inversión total (inversión inicial, préstamos, activos fijos).",
                            "Balance general y análisis de costos.",
                            "Depreciaciones del equipo.",
                            "Evaluación financiera: flujo neto de efectivo, VAN, TIR e IR."
                        ],
                        "descripciones": [
                            "Presenta inversión total, balance general, depreciaciones y la evaluación financiera completa (flujo neto, VAN, TIR e IR), con cálculos correctos e interpretados.",
                            "Presenta todos los apartados, pero falta algún indicador o no se interpretan los resultados.",
                            "Falta la evaluación financiera (VAN, TIR, IR) o hay errores importantes en los cálculos.",
                            "Solo presenta la inversión o costos aislados.",
                            "No presenta el estudio financiero."
                        ]
                    }
                ]
            },
            {
                "nombre": "Complementos y cierre",
                "criterios": [
                    {
                        "nombre": "Normas ambientales y patentes",
                        "max": 0.1,
                        "subtemas": [
                            "Normas ambientales que aplican al proyecto, su justificación e implicaciones.",
                            "Cómo podría patentar su marca o prototipo."
                        ],
                        "descripciones": [
                            "Menciona las normas que aplican y sus implicaciones, y explica cómo patentaría su marca o prototipo.",
                            "Menciona las normas y la patente, pero sin explicar sus implicaciones.",
                            "Solo aborda uno de los dos temas.",
                            "La información es incorrecta o no aplica al proyecto.",
                            "No presenta el apartado."
                        ]
                    },
                    {
                        "nombre": "Marketing (publicidad)",
                        "max": 0.1,
                        "subtemas": [
                            "Cómo publicitaría el producto.",
                            "Flyer, slogan u otro material publicitario."
                        ],
                        "descripciones": [
                            "Explica su estrategia de publicidad y presenta flyer y slogan.",
                            "Presenta material publicitario, con una explicación breve.",
                            "Solo menciona cómo lo publicitaría, sin material.",
                            "La propuesta es muy general o no corresponde al producto.",
                            "No presenta el apartado."
                        ]
                    },
                    {
                        "nombre": "Conclusiones",
                        "max": 0.1,
                        "subtemas": [
                            "Describe sus aprendizajes."
                        ],
                        "descripciones": [
                            "Describe con claridad sus aprendizajes y los relaciona con los resultados del proyecto.",
                            "Describe sus aprendizajes de forma general.",
                            "Las conclusiones son muy breves o solo repiten el contenido.",
                            "Las conclusiones no se relacionan con el proyecto.",
                            "No presenta conclusiones."
                        ]
                    },
                    {
                        "nombre": "Bibliografía",
                        "max": 0.1,
                        "subtemas": [
                            "Referencias en norma APA, última edición.",
                            "Fuentes confiables."
                        ],
                        "descripciones": [
                            "Todas las referencias están en norma APA y son fuentes confiables.",
                            "Las referencias son adecuadas, con errores menores de formato.",
                            "Varias referencias no siguen la norma APA o son poco confiables.",
                            "Hay muy pocas referencias y sin formato.",
                            "No presenta bibliografía."
                        ]
                    },
                    {
                        "nombre": "Anexos",
                        "max": 0.1,
                        "subtemas": [
                            "Mapa de empatía (puede estar integrado en el documento).",
                            "Business Model Canvas (puede estar integrado en el documento).",
                            "Encuestas primarias y secundarias completas.",
                            "Cotizaciones y comparación de productos."
                        ],
                        "descripciones": [
                            "Incluye todos los anexos.",
                            "Falta uno de los anexos.",
                            "Faltan dos de los anexos.",
                            "Solo incluye uno de los anexos.",
                            "No presenta anexos."
                        ]
                    }
                ]
            }
        ]
    }
};
