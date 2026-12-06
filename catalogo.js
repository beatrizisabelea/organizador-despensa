// Catálogo genérico de itens de despensa.
// Validades e consumos são ESTIMATIVAS médias para produto FECHADO — sempre confira a embalagem.
// armazenamento: "ambiente" | "geladeira" | "freezer"
// congela: "sim" | "nao" | "cuidado"
// consumoSemanal: sugestão inicial para 2 adultos (na unidade indicada) — ajuste no item.

export const CATEGORIAS = [
  "Grãos & Massas",
  "Enlatados & Conservas",
  "Laticínios & Ovos",
  "Proteínas",
  "Congelados",
  "Padaria",
  "Café & Bebidas",
  "Óleos & Temperos",
  "Limpeza",
  "Higiene",
  "Pets",
  "Buff de Felicidade",
  "Outros"
];

export const CATALOGO = [
  // Grãos & Massas
  { id: "arroz-branco", nome: "Arroz branco", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "kg", consumoSemanal: 1, aberto: "Pote bem fechado, longe de umidade.", congela: "nao", dica: "Guarde em pote hermético para evitar carunchos." },
  { id: "arroz-japones", nome: "Arroz japonês", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "kg", consumoSemanal: 0.25, aberto: "Pote bem fechado.", congela: "nao", dica: "Arroz cozido para onigiri congela bem em porções embaladas." },
  { id: "feijao-carioca", nome: "Feijão carioca", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "kg", consumoSemanal: 0.25, aberto: "Pote fechado.", congela: "nao", dica: "Feijão cozido congela bem por até 3 meses." },
  { id: "feijao-preto", nome: "Feijão preto", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "kg", consumoSemanal: 0.25, aberto: "Pote fechado.", congela: "nao", dica: "Feijão cozido congela bem por até 3 meses." },
  { id: "feijao-fradinho", nome: "Feijão fradinho", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "pct 500 g", consumoSemanal: 0.25, aberto: "Pote fechado.", congela: "nao", dica: "Cozido, congela bem em porções." },
  { id: "macarrao", nome: "Macarrão seco", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 540, unidade: "pct 500 g", consumoSemanal: 0.5, aberto: "Feche bem o pacote.", congela: "nao", dica: "" },
  { id: "flocao", nome: "Flocão de milho (cuscuz)", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 180, unidade: "pct 500 g", consumoSemanal: 0.25, aberto: "Pote hermético; use em até 1 mês.", congela: "nao", dica: "" },
  { id: "farinha-mandioca", nome: "Farinha de mandioca", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 180, unidade: "pct 500 g", consumoSemanal: 0.1, aberto: "Pote hermético.", congela: "nao", dica: "" },
  { id: "aveia", nome: "Aveia em flocos", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 270, unidade: "pct", consumoSemanal: 0.25, aberto: "Pote fechado.", congela: "nao", dica: "" },
  { id: "acucar", nome: "Açúcar", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 730, unidade: "kg", consumoSemanal: 0.1, aberto: "Pote fechado.", congela: "nao", dica: "" },
  { id: "sal", nome: "Sal", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 1095, unidade: "kg", consumoSemanal: 0.05, aberto: "Pote fechado.", congela: "nao", dica: "" },

  // Enlatados & Conservas
  { id: "atum-lata", nome: "Atum em lata", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 1095, unidade: "latas", consumoSemanal: 1, aberto: "Tire da lata, pote de vidro na geladeira, até 2 dias.", congela: "cuidado", dica: "Compare pelo preço por kg do peso drenado." },
  { id: "sardinha-lata", nome: "Sardinha em lata", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 1095, unidade: "latas", consumoSemanal: 0.5, aberto: "Pote de vidro na geladeira, até 2 dias.", congela: "nao", dica: "" },
  { id: "milho-lata", nome: "Milho verde em lata", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 730, unidade: "latas", consumoSemanal: 0.5, aberto: "Fora da lata, na geladeira, até 3 dias.", congela: "sim", dica: "Escorrido, congela bem em saquinhos." },
  { id: "ervilha-lata", nome: "Ervilha em lata", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 730, unidade: "latas", consumoSemanal: 0.25, aberto: "Fora da lata, na geladeira, até 3 dias.", congela: "sim", dica: "" },
  { id: "seleta-legumes", nome: "Seleta de legumes em conserva", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 730, unidade: "latas", consumoSemanal: 0.25, aberto: "Fora da lata, na geladeira, até 3 dias.", congela: "sim", dica: "Compare com legumes congelados." },
  { id: "molho-tomate", nome: "Molho de tomate / passata", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 365, unidade: "unid", consumoSemanal: 1, aberto: "Geladeira em pote fechado, 3 a 5 dias.", congela: "sim", dica: "Sobrou? Congele em forminha de gelo. Prefira só tomate, sal e açúcar." },
  { id: "extrato-tomate", nome: "Extrato de tomate", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 730, unidade: "unid", consumoSemanal: 0.25, aberto: "Geladeira, até 5 dias.", congela: "sim", dica: "Congele em colheradas para usar aos poucos." },

  // Laticínios & Ovos
  { id: "leite-uht", nome: "Leite UHT (caixinha)", categoria: "Laticínios & Ovos", armazenamento: "ambiente", validadeDias: 120, unidade: "L", consumoSemanal: 2, aberto: "Geladeira, até 3 dias.", congela: "nao", dica: "Fechado, fica fora da geladeira. Compare a caixa com 12." },
  { id: "leite-fresco", nome: "Leite fresco (pasteurizado)", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 5, unidade: "L", consumoSemanal: 2, aberto: "Geladeira, até 2 dias.", congela: "nao", dica: "" },
  { id: "mussarela-fatiada", nome: "Mussarela fatiada", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 30, unidade: "bandejas", consumoSemanal: 1, aberto: "Geladeira bem embalada, até 5 dias.", congela: "sim", dica: "Congela bem fatiada, separando as fatias com papel-manteiga. Melhor para usar derretida." },
  { id: "requeijao", nome: "Requeijão cremoso", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 60, unidade: "potes", consumoSemanal: 0.5, aberto: "Geladeira, 5 a 7 dias.", congela: "nao", dica: "Não congele: separa e fica granulado. Evite 'especialidade láctea' ou 'mistura'." },
  { id: "manteiga", nome: "Manteiga", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 90, unidade: "potes", consumoSemanal: 0.25, aberto: "Geladeira, até 1 mês.", congela: "sim", dica: "" },
  { id: "iogurte", nome: "Iogurte natural", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 30, unidade: "potes", consumoSemanal: 1, aberto: "Geladeira, até 3 dias.", congela: "cuidado", dica: "" },
  { id: "ovos", nome: "Ovos", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 30, unidade: "unid", consumoSemanal: 8, aberto: "", congela: "nao", dica: "Guarde na geladeira, longe da porta. Não congele com casca." },

  // Proteínas (freezer)
  { id: "sobrecoxa", nome: "Filé de sobrecoxa (congelado)", categoria: "Proteínas", armazenamento: "freezer", validadeDias: 180, unidade: "kg", consumoSemanal: 0.5, aberto: "Descongele na geladeira e use em até 2 dias.", congela: "sim", dica: "Nunca recongele cru depois de descongelado." },
  { id: "coxinha-asa", nome: "Coxinha da asa (congelada)", categoria: "Proteínas", armazenamento: "freezer", validadeDias: 180, unidade: "kg", consumoSemanal: 0.5, aberto: "Descongele na geladeira e use em até 2 dias.", congela: "sim", dica: "" },
  { id: "patinho-moido", nome: "Carne moída de patinho (congelada)", categoria: "Proteínas", armazenamento: "freezer", validadeDias: 120, unidade: "kg", consumoSemanal: 0.5, aberto: "Descongele na geladeira e use em até 1 dia.", congela: "sim", dica: "Pronta em cubos de 100 g, dura ~3 meses no freezer." },
  { id: "hamburguer", nome: "Hambúrguer congelado", categoria: "Proteínas", armazenamento: "freezer", validadeDias: 120, unidade: "unid", consumoSemanal: 2, aberto: "", congela: "sim", dica: "" },
  { id: "tilapia", nome: "Tilápia congelada", categoria: "Proteínas", armazenamento: "freezer", validadeDias: 180, unidade: "kg", consumoSemanal: 0.25, aberto: "Descongele na geladeira e use em até 1 dia.", congela: "sim", dica: "" },
  { id: "salmao", nome: "Salmão congelado", categoria: "Proteínas", armazenamento: "freezer", validadeDias: 90, unidade: "kg", consumoSemanal: 0.25, aberto: "Descongele na geladeira e use em até 1 dia.", congela: "sim", dica: "" },

  // Congelados
  { id: "brocolis", nome: "Brócolis congelado", categoria: "Congelados", armazenamento: "freezer", validadeDias: 365, unidade: "pct", consumoSemanal: 0.5, aberto: "Feche bem o pacote no freezer.", congela: "sim", dica: "Vai direto para a air fryer ou panela, sem descongelar." },
  { id: "cenoura-baby", nome: "Cenoura baby congelada", categoria: "Congelados", armazenamento: "freezer", validadeDias: 365, unidade: "pct", consumoSemanal: 0.5, aberto: "Feche bem o pacote no freezer.", congela: "sim", dica: "" },
  { id: "mandioca-congelada", nome: "Mandioca congelada", categoria: "Congelados", armazenamento: "freezer", validadeDias: 365, unidade: "pct", consumoSemanal: 0.5, aberto: "Feche bem o pacote no freezer.", congela: "sim", dica: "Já descascada: cozinhe direto do freezer." },
  { id: "legumes-mix", nome: "Mix de legumes congelado", categoria: "Congelados", armazenamento: "freezer", validadeDias: 365, unidade: "pct", consumoSemanal: 0.5, aberto: "Feche bem o pacote no freezer.", congela: "sim", dica: "" },
  { id: "lasanha-pronta", nome: "Lasanha congelada (pronta)", categoria: "Congelados", armazenamento: "freezer", validadeDias: 180, unidade: "unid", consumoSemanal: 0.25, aberto: "", congela: "sim", dica: "" },

  // Padaria
  { id: "pao-forma", nome: "Pão de forma", categoria: "Padaria", armazenamento: "ambiente", validadeDias: 10, unidade: "pct", consumoSemanal: 1, aberto: "Feche bem; até 5 dias.", congela: "sim", dica: "Congela fatiado e vai direto para a torradeira." },
  { id: "pao-hamburguer", nome: "Pão de hambúrguer", categoria: "Padaria", armazenamento: "ambiente", validadeDias: 10, unidade: "pct", consumoSemanal: 0.5, aberto: "Feche bem; até 5 dias.", congela: "sim", dica: "Congela bem; esquente direto do freezer." },

  // Café & Bebidas
  { id: "cafe-moido", nome: "Café moído", categoria: "Café & Bebidas", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.5, aberto: "Pote hermético, longe da luz; melhor em até 1 mês.", congela: "cuidado", dica: "Evite abrir e fechar no freezer: condensa umidade." },
  { id: "cafe-grao", nome: "Café em grão", categoria: "Café & Bebidas", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.5, aberto: "Pote com válvula, longe da luz.", congela: "cuidado", dica: "" },

  // Óleos & Temperos
  { id: "azeite", nome: "Azeite", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 540, unidade: "garrafas", consumoSemanal: 0.15, aberto: "Longe da luz e do fogão; até 3 meses.", congela: "nao", dica: "" },
  { id: "oleo", nome: "Óleo de cozinha", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 365, unidade: "garrafas", consumoSemanal: 0.1, aberto: "Longe da luz.", congela: "nao", dica: "" },
  { id: "vinagre", nome: "Vinagre", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 730, unidade: "garrafas", consumoSemanal: 0.05, aberto: "", congela: "nao", dica: "" },

  // Limpeza
  { id: "detergente", nome: "Detergente", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 730, unidade: "unid", consumoSemanal: 0.25, aberto: "", congela: "nao", dica: "" },
  { id: "sabao-roupa", nome: "Sabão líquido para roupa", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 730, unidade: "unid", consumoSemanal: 0.1, aberto: "", congela: "nao", dica: "" },
  { id: "agua-sanitaria", nome: "Água sanitária", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 180, unidade: "L", consumoSemanal: 0.1, aberto: "Longe da luz; perde força com o tempo.", congela: "nao", dica: "Não estoque demais: perde efeito em alguns meses." },
  { id: "pastilha-lava-loucas", nome: "Pastilha de lava-louças", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 730, unidade: "unid", consumoSemanal: 5, aberto: "Pote seco e fechado.", congela: "nao", dica: "" },
  { id: "esponja", nome: "Esponja", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 3650, unidade: "unid", consumoSemanal: 0.5, aberto: "", congela: "nao", dica: "" },

  // Higiene
  { id: "papel-higienico", nome: "Papel higiênico", categoria: "Higiene", armazenamento: "ambiente", validadeDias: 3650, unidade: "rolos", consumoSemanal: 3, aberto: "", congela: "nao", dica: "" },

  // Pets
  { id: "racao-gato", nome: "Ração de gato", categoria: "Pets", armazenamento: "ambiente", validadeDias: 365, unidade: "kg", consumoSemanal: 1, aberto: "Pote hermético; use em até 6 semanas.", congela: "nao", dica: "" },
  { id: "areia-gato", nome: "Areia de gato", categoria: "Pets", armazenamento: "ambiente", validadeDias: 3650, unidade: "kg", consumoSemanal: 4, aberto: "Lugar seco.", congela: "nao", dica: "" }
];
