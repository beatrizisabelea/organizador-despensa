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
  "Hortifrúti",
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
  { id: "areia-gato", nome: "Areia de gato", categoria: "Pets", armazenamento: "ambiente", validadeDias: 3650, unidade: "kg", consumoSemanal: 4, aberto: "Lugar seco.", congela: "nao", dica: "" },
  { id: "sache-gato", nome: "Sachê de gato", categoria: "Pets", armazenamento: "ambiente", validadeDias: 540, unidade: "unid", consumoSemanal: 14, emb: [85, "g"], aberto: "Geladeira tampado, até 2 dias.", congela: "nao", dica: "" },
  { id: "petisco-gato", nome: "Petisco de gato", categoria: "Pets", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.5, aberto: "Feche bem o pacote.", congela: "nao", dica: "" },

  // Bebidas
  { id: "refri-zero", nome: "Refrigerante zero", categoria: "Café & Bebidas", armazenamento: "ambiente", validadeDias: 180, unidade: "unid", consumoSemanal: 2, emb: [2, "L"], aberto: "Geladeira bem tampado, 2 a 3 dias.", congela: "nao", dica: "Compare lata x garrafa pelo preço por litro." },
  { id: "suco-laranja", nome: "Suco de laranja integral", categoria: "Café & Bebidas", armazenamento: "geladeira", validadeDias: 30, unidade: "unid", consumoSemanal: 2, emb: [900, "ml"], aberto: "Geladeira, até 5 dias.", congela: "sim", dica: "Congela em forminha de gelo." },
  { id: "agua-gas", nome: "Água com gás", categoria: "Café & Bebidas", armazenamento: "ambiente", validadeDias: 365, unidade: "unid", consumoSemanal: 4, emb: [500, "ml"], aberto: "", congela: "nao", dica: "" },
  { id: "cha", nome: "Chá (sachês)", categoria: "Café & Bebidas", armazenamento: "ambiente", validadeDias: 540, unidade: "cx", consumoSemanal: 0.25, emb: [10, "unid"], aberto: "Pote fechado.", congela: "nao", dica: "" },
  { id: "vinho", nome: "Vinho", categoria: "Café & Bebidas", armazenamento: "ambiente", validadeDias: 1095, unidade: "garrafas", consumoSemanal: 0.5, emb: [750, "ml"], aberto: "Tampado na geladeira, 3 a 5 dias.", congela: "nao", dica: "Guarde deitado, longe da luz." },
  { id: "cerveja", nome: "Cerveja", categoria: "Café & Bebidas", armazenamento: "ambiente", validadeDias: 180, unidade: "latas", consumoSemanal: 4, emb: [350, "ml"], aberto: "", congela: "nao", dica: "" },

  // Mercearia
  { id: "grao-de-bico", nome: "Grão-de-bico", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.15, emb: [500, "g"], aberto: "Pote fechado.", congela: "nao", dica: "Cozido, congela bem." },
  { id: "lentilha", nome: "Lentilha", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.15, emb: [500, "g"], aberto: "Pote fechado.", congela: "nao", dica: "" },
  { id: "quinoa", nome: "Quinoa", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.1, emb: [250, "g"], aberto: "Pote fechado.", congela: "nao", dica: "" },
  { id: "goma-tapioca", nome: "Goma de tapioca", categoria: "Grãos & Massas", armazenamento: "geladeira", validadeDias: 60, unidade: "pct", consumoSemanal: 0.25, emb: [500, "g"], aberto: "Geladeira, bem fechada.", congela: "nao", dica: "" },
  { id: "granola", nome: "Granola", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 180, unidade: "pct", consumoSemanal: 0.25, emb: [800, "g"], aberto: "Pote fechado, até 1 mês.", congela: "nao", dica: "" },
  { id: "pasta-amendoim", nome: "Pasta de amendoim", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "potes", consumoSemanal: 0.1, emb: [500, "g"], aberto: "Ambiente, até 3 meses.", congela: "nao", dica: "" },
  { id: "castanhas", nome: "Castanhas / mix de nuts", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 180, unidade: "pct", consumoSemanal: 0.25, emb: [200, "g"], aberto: "Pote fechado; geladeira se demorar.", congela: "sim", dica: "Congelar evita ranço." },
  { id: "mel", nome: "Mel", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 730, unidade: "potes", consumoSemanal: 0.05, emb: [300, "g"], aberto: "Ambiente; cristalizar é normal.", congela: "nao", dica: "" },
  { id: "creme-leite", nome: "Creme de leite (caixinha)", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 240, unidade: "unid", consumoSemanal: 0.5, emb: [200, "g"], aberto: "Geladeira, até 2 dias.", congela: "cuidado", dica: "" },
  { id: "leite-condensado", nome: "Leite condensado", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 365, unidade: "unid", consumoSemanal: 0.25, emb: [395, "g"], aberto: "Pote de vidro na geladeira, até 5 dias.", congela: "nao", dica: "" },
  { id: "leite-coco", nome: "Leite de coco", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 365, unidade: "unid", consumoSemanal: 0.25, emb: [200, "ml"], aberto: "Geladeira, até 3 dias.", congela: "sim", dica: "" },
  { id: "palmito", nome: "Palmito em conserva", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 730, unidade: "vidros", consumoSemanal: 0.1, emb: [300, "g"], aberto: "Na própria salmoura, geladeira, até 5 dias.", congela: "nao", dica: "Compare pelo peso drenado." },
  { id: "azeitona", nome: "Azeitona", categoria: "Enlatados & Conservas", armazenamento: "ambiente", validadeDias: 540, unidade: "vidros", consumoSemanal: 0.1, emb: [200, "g"], aberto: "Na salmoura, geladeira, até 3 semanas.", congela: "nao", dica: "" },

  // Temperos e molhos (onigiri incluso)
  { id: "shoyu", nome: "Shoyu", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 540, unidade: "garrafas", consumoSemanal: 0.1, emb: [500, "ml"], aberto: "Geladeira conserva melhor o sabor.", congela: "nao", dica: "" },
  { id: "alga-nori", nome: "Alga nori", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.25, emb: [10, "unid"], aberto: "Saco bem fechado e seco; umidade estraga.", congela: "nao", dica: "Para os onigiris." },
  { id: "gergelim", nome: "Gergelim", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.05, emb: [100, "g"], aberto: "Pote fechado.", congela: "sim", dica: "" },
  { id: "vinagre-arroz", nome: "Vinagre de arroz", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 730, unidade: "garrafas", consumoSemanal: 0.05, emb: [500, "ml"], aberto: "", congela: "nao", dica: "" },
  { id: "maionese", nome: "Maionese", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 180, unidade: "unid", consumoSemanal: 0.15, emb: [500, "g"], aberto: "Geladeira depois de aberta, até 1 mês.", congela: "nao", dica: "" },
  { id: "mostarda", nome: "Mostarda", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 365, unidade: "unid", consumoSemanal: 0.05, emb: [200, "g"], aberto: "Geladeira depois de aberta.", congela: "nao", dica: "" },
  { id: "ketchup", nome: "Ketchup", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 365, unidade: "unid", consumoSemanal: 0.05, emb: [400, "g"], aberto: "Geladeira depois de aberto.", congela: "nao", dica: "" },
  { id: "alho", nome: "Alho", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 30, unidade: "cabeças", consumoSemanal: 1, aberto: "", congela: "sim", dica: "Descascado e picado, congela em porções." },

  // Frios e laticínios extras
  { id: "parmesao", nome: "Parmesão ralado", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 90, unidade: "pct", consumoSemanal: 0.25, emb: [100, "g"], aberto: "Geladeira, até 1 mês.", congela: "sim", dica: "" },
  { id: "peito-peru", nome: "Peito de peru / presunto fatiado", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 30, unidade: "bandejas", consumoSemanal: 1, emb: [200, "g"], aberto: "Geladeira, até 5 dias.", congela: "sim", dica: "" },
  { id: "cream-cheese", nome: "Cream cheese", categoria: "Laticínios & Ovos", armazenamento: "geladeira", validadeDias: 60, unidade: "potes", consumoSemanal: 0.25, emb: [150, "g"], aberto: "Geladeira, até 7 dias.", congela: "nao", dica: "" },
  { id: "pao-queijo", nome: "Pão de queijo congelado", categoria: "Congelados", armazenamento: "freezer", validadeDias: 180, unidade: "pct", consumoSemanal: 0.25, emb: [1, "kg"], aberto: "Feche bem o pacote no freezer.", congela: "sim", dica: "Direto do freezer para a air fryer." },

  // Hortifrúti (recorrentes)
  { id: "banana", nome: "Banana", categoria: "Hortifrúti", armazenamento: "ambiente", validadeDias: 6, unidade: "kg", consumoSemanal: 1, emb: [1, "kg"], aberto: "", congela: "sim", dica: "Madura demais? Descasque e congele para vitamina." },
  { id: "limao", nome: "Limão", categoria: "Hortifrúti", armazenamento: "geladeira", validadeDias: 14, unidade: "kg", consumoSemanal: 0.3, emb: [1, "kg"], aberto: "", congela: "sim", dica: "Suco congela em forminha." },
  { id: "cebola", nome: "Cebola", categoria: "Hortifrúti", armazenamento: "ambiente", validadeDias: 30, unidade: "kg", consumoSemanal: 0.5, emb: [1, "kg"], aberto: "Cortada: pote fechado na geladeira, 5 dias.", congela: "sim", dica: "Lugar seco e ventilado, longe da batata." },
  { id: "tomate", nome: "Tomate", categoria: "Hortifrúti", armazenamento: "ambiente", validadeDias: 7, unidade: "kg", consumoSemanal: 0.5, emb: [1, "kg"], aberto: "", congela: "cuidado", dica: "Fora da geladeira até amadurecer." },
  { id: "batata", nome: "Batata", categoria: "Hortifrúti", armazenamento: "ambiente", validadeDias: 21, unidade: "kg", consumoSemanal: 0.5, emb: [1, "kg"], aberto: "", congela: "cuidado", dica: "Escuro e seco, longe da cebola." },

  // Casa
  { id: "papel-manteiga", nome: "Papel-manteiga", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 3650, unidade: "rolos", consumoSemanal: 0.05, aberto: "", congela: "nao", dica: "Útil para congelar fatias separadas." },
  { id: "filme-pvc", nome: "Filme PVC", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 3650, unidade: "rolos", consumoSemanal: 0.05, aberto: "", congela: "nao", dica: "" },
  { id: "saco-zip", nome: "Saco zip para freezer", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 3650, unidade: "cx", consumoSemanal: 0.1, aberto: "", congela: "nao", dica: "Para os cubos de marmita." },
  { id: "saco-lixo", nome: "Saco de lixo", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 3650, unidade: "rolos", consumoSemanal: 0.25, aberto: "", congela: "nao", dica: "" },
  { id: "papel-toalha", nome: "Papel toalha", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 3650, unidade: "rolos", consumoSemanal: 0.5, aberto: "", congela: "nao", dica: "" },
  { id: "amaciante", nome: "Amaciante", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 730, unidade: "unid", consumoSemanal: 0.1, emb: [2, "L"], aberto: "", congela: "nao", dica: "" },
  { id: "multiuso", nome: "Limpador multiuso", categoria: "Limpeza", armazenamento: "ambiente", validadeDias: 730, unidade: "unid", consumoSemanal: 0.1, emb: [500, "ml"], aberto: "", congela: "nao", dica: "" },
  { id: "sabonete", nome: "Sabonete", categoria: "Higiene", armazenamento: "ambiente", validadeDias: 1095, unidade: "unid", consumoSemanal: 0.5, aberto: "", congela: "nao", dica: "" },
  { id: "shampoo", nome: "Shampoo / condicionador", categoria: "Higiene", armazenamento: "ambiente", validadeDias: 1095, unidade: "unid", consumoSemanal: 0.15, aberto: "", congela: "nao", dica: "" },
  { id: "creme-dental", nome: "Creme dental", categoria: "Higiene", armazenamento: "ambiente", validadeDias: 730, unidade: "unid", consumoSemanal: 0.25, aberto: "", congela: "nao", dica: "" },
  { id: "fio-dental", nome: "Fio dental", categoria: "Higiene", armazenamento: "ambiente", validadeDias: 3650, unidade: "unid", consumoSemanal: 0.1, aberto: "", congela: "nao", dica: "" },
  { id: "desodorante", nome: "Desodorante", categoria: "Higiene", armazenamento: "ambiente", validadeDias: 1095, unidade: "unid", consumoSemanal: 0.25, aberto: "", congela: "nao", dica: "" },

  // Buff de Felicidade
  { id: "chocolate", nome: "Chocolate", categoria: "Buff de Felicidade", armazenamento: "ambiente", validadeDias: 270, unidade: "unid", consumoSemanal: 1, emb: [90, "g"], aberto: "Lugar fresco.", congela: "cuidado", dica: "" }
];

// Embalagem padrão dos itens acima (para calcular R$/kg, R$/L ou R$/unid).
export const EMB = {
  "arroz-branco": [1, "kg"], "arroz-japones": [1, "kg"], "feijao-carioca": [1, "kg"], "feijao-preto": [1, "kg"], "feijao-fradinho": [500, "g"],
  "macarrao": [500, "g"], "flocao": [500, "g"], "farinha-mandioca": [500, "g"], "aveia": [250, "g"], "acucar": [1, "kg"], "sal": [1, "kg"],
  "atum-lata": [120, "g"], "sardinha-lata": [84, "g"], "milho-lata": [170, "g"], "ervilha-lata": [170, "g"], "seleta-legumes": [170, "g"],
  "molho-tomate": [340, "g"], "extrato-tomate": [190, "g"], "leite-uht": [1, "L"], "leite-fresco": [1, "L"], "mussarela-fatiada": [150, "g"],
  "requeijao": [200, "g"], "manteiga": [200, "g"], "iogurte": [170, "g"], "ovos": [1, "unid"], "sobrecoxa": [1, "kg"], "coxinha-asa": [1, "kg"],
  "patinho-moido": [1, "kg"], "hamburguer": [1, "unid"], "tilapia": [1, "kg"], "salmao": [1, "kg"], "brocolis": [300, "g"], "cenoura-baby": [300, "g"],
  "mandioca-congelada": [1, "kg"], "legumes-mix": [300, "g"], "lasanha-pronta": [600, "g"], "pao-forma": [400, "g"], "pao-hamburguer": [4, "unid"],
  "cafe-moido": [250, "g"], "cafe-grao": [250, "g"], "azeite": [500, "ml"], "oleo": [900, "ml"], "vinagre": [750, "ml"], "detergente": [500, "ml"],
  "sabao-roupa": [3, "L"], "agua-sanitaria": [1, "L"], "pastilha-lava-loucas": [1, "unid"], "esponja": [1, "unid"], "papel-higienico": [1, "unid"],
  "racao-gato": [1, "kg"], "areia-gato": [1, "kg"]
};

// Itens extras usados pelas receitas base
CATALOGO.push(
  { id: "massa-lasanha", nome: "Massa de lasanha", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 540, unidade: "pct", consumoSemanal: 0.1, emb: [500, "g"], aberto: "Feche bem o pacote.", congela: "nao", dica: "A massa pré-cozida vai direto ao forno." },
  { id: "milho-pipoca", nome: "Milho de pipoca", categoria: "Grãos & Massas", armazenamento: "ambiente", validadeDias: 365, unidade: "pct", consumoSemanal: 0.1, emb: [500, "g"], aberto: "Pote fechado.", congela: "nao", dica: "" },
  { id: "tempero-pipoca", nome: "Tempero para pipoca", categoria: "Óleos & Temperos", armazenamento: "ambiente", validadeDias: 365, unidade: "unid", consumoSemanal: 0.5, emb: [5, "g"], aberto: "", congela: "nao", dica: "Cada sabor pode ser um lote (marca: \"Sazon churrasco\")." }
);

// Receitas base. Ingredientes: [id do catálogo, quantidade na unidade do item].
// rendimento > 0 = vira porções em Prontos ao marcar "Fiz".
export const RECEITAS_BASE = [
  { id: "onigiri", grupo: "Do dia a dia", nome: "Onigiri de preguiçoso (atum ou salmão)", rendimento: 0, pesoPorcao: "", validadeDias: 1,
    ingredientes: [["arroz-japones", 0.3], ["atum-lata", 1], ["alga-nori", 0.3], ["shoyu", 0.02], ["gergelim", 0.1], ["vinagre-arroz", 0.03], ["maionese", 0.05]],
    preparo: "Cozinhe o arroz japonês e tempere com o vinagre de arroz. Misture o atum escorrido (ou 150 g de salmão cozido e desfiado) com maionese e shoyu. Forre um pote com filme, faça uma camada de arroz, o recheio e mais arroz; aperte, corte em quadrados e envolva com a alga. Finalize com gergelim. Para trocar por salmão, edite o ingrediente." },
  { id: "lasanha", grupo: "Do dia a dia", nome: "Lasanha de carne moída", rendimento: 6, pesoPorcao: "300 g", validadeDias: 90,
    ingredientes: [["massa-lasanha", 1], ["patinho-moido", 0.5], ["molho-tomate", 2], ["peito-peru", 1], ["mussarela-fatiada", 2], ["cebola", 0.15], ["alho", 0.3]],
    preparo: "Refogue cebola e alho, junte a carne moída até dourar e acrescente o molho (ou extrato/passata com um pouco de água). Monte em camadas: molho, massa, presunto, queijo, repita e termine com molho e queijo. Forno a 200 °C coberto com papel-alumínio por 30 min e mais 10 min sem. Para congelar, porcione depois de frio." },
  { id: "escondidinho", grupo: "Do dia a dia", nome: "Escondidinho de carne", rendimento: 6, pesoPorcao: "300 g", validadeDias: 90,
    ingredientes: [["mandioca-congelada", 1], ["patinho-moido", 0.5], ["requeijao", 1], ["mussarela-fatiada", 1], ["manteiga", 0.1], ["leite-uht", 0.2], ["cebola", 0.15], ["alho", 0.3]],
    preparo: "Cozinhe a mandioca até desmanchar e amasse com manteiga e leite até virar purê. Refogue cebola, alho e a carne moída. Em um refratário: carne, uma camada de requeijão, o purê por cima e a mussarela. Forno a 200 °C até gratinar (uns 20 min)." },
  { id: "fradinho", grupo: "Nordestinas", nome: "Feijão fradinho com farofa de cuscuz", rendimento: 4, pesoPorcao: "250 g", validadeDias: 90,
    ingredientes: [["feijao-fradinho", 1], ["flocao", 0.4], ["manteiga", 0.1], ["ovos", 2], ["cebola", 0.15], ["alho", 0.3]],
    preparo: "Cozinhe o fradinho na pressão por uns 10 min (sem deixar desmanchar) e tempere com cebola e alho refogados. Farofa: derreta a manteiga, refogue cebola, junte os ovos mexidos e o flocão, mexendo até ficar soltinho. Congele o feijão em porções; a farofa é melhor feita na hora." },
  { id: "cuscuz-recheado", grupo: "Nordestinas", nome: "Cuscuz recheado com ovo e carne", rendimento: 0, pesoPorcao: "", validadeDias: 1,
    ingredientes: [["flocao", 0.5], ["ovos", 3], ["patinho-moido", 0.2], ["manteiga", 0.05], ["sal", 0.005]],
    preparo: "Hidrate o flocão com água e sal por 10 min e cozinhe na cuscuzeira por uns 10 min. Enquanto isso, refogue a carne moída e faça ovos mexidos. Abra o cuscuz quente, passe manteiga e recheie." },
  { id: "bolonhesa", grupo: "Rápidas pós-plantão", nome: "Macarrão à bolonhesa", rendimento: 4, pesoPorcao: "350 g", validadeDias: 90,
    ingredientes: [["macarrao", 1], ["patinho-moido", 0.5], ["molho-tomate", 1], ["cebola", 0.15], ["alho", 0.3], ["parmesao", 0.3]],
    preparo: "Refogue cebola e alho, doure a carne moída e junte o molho; deixe apurar 10 min. Cozinhe o macarrão al dente, misture e finalize com parmesão. O molho sozinho congela muito bem em porções." },
  { id: "frango-airfryer", grupo: "Rápidas pós-plantão", nome: "Frango com legumes na air fryer", rendimento: 0, pesoPorcao: "", validadeDias: 1,
    ingredientes: [["sobrecoxa", 0.6], ["brocolis", 1], ["cenoura-baby", 1], ["azeite", 0.05], ["alho", 0.3]],
    preparo: "Tempere a sobrecoxa com alho, sal e azeite. Na travessa da air fryer, junte os legumes congelados, um fio de azeite e tempero. Air fryer a 200 °C por uns 25 min, mexendo na metade, até o frango dourar e ficar bem cozido por dentro." },
  { id: "omelete", grupo: "Rápidas pós-plantão", nome: "Omelete de queijo e peito de peru", rendimento: 0, pesoPorcao: "", validadeDias: 1,
    ingredientes: [["ovos", 3], ["mussarela-fatiada", 0.3], ["peito-peru", 0.3], ["leite-uht", 0.03]],
    preparo: "Bata os ovos com um pouco de leite e sal. Despeje na frigideira untada em fogo médio, coloque queijo e peito de peru, dobre ao meio quando firmar." },
  { id: "hamburguer", grupo: "Fim de semana", nome: "Hambúrguer no grill", rendimento: 0, pesoPorcao: "", validadeDias: 1,
    ingredientes: [["hamburguer", 2], ["pao-hamburguer", 0.5], ["mussarela-fatiada", 0.3], ["maionese", 0.03]],
    preparo: "Grelhe os hambúrgueres no grill que escorre a gordura, coloque o queijo no final para derreter, aqueça os pães e monte com o molho que preferir." },
  { id: "pipoca", grupo: "Fim de semana", nome: "Pipoca temperada", rendimento: 0, pesoPorcao: "", validadeDias: 1,
    ingredientes: [["milho-pipoca", 0.2], ["manteiga", 0.05], ["tempero-pipoca", 1]],
    preparo: "Estoure o milho com um fio de óleo ou manteiga em panela tampada, sacudindo de vez em quando. Ainda quente, espalhe o tempero do sabor do dia." },
  { id: "cubo-carne", grupo: "Marmitas da semana: proteína", nome: "Cubos de carne moída refogada", rendimento: 10, pesoPorcao: "100 g", validadeDias: 90,
    ingredientes: [["patinho-moido", 1], ["cebola", 0.2], ["alho", 0.5], ["extrato-tomate", 1]],
    preparo: "Refogue cebola e alho, doure a carne em fogo alto (em partes, para não cozinhar no vapor), junte o extrato e um pouco de água. Esfrie rápido, porcione em forminhas de 100 g, congele e depois passe os cubos para um saco zip." },
  { id: "cubo-frango", grupo: "Marmitas da semana: proteína", nome: "Cubos de frango desfiado", rendimento: 10, pesoPorcao: "100 g", validadeDias: 90,
    ingredientes: [["sobrecoxa", 1], ["cebola", 0.2], ["alho", 0.5], ["extrato-tomate", 1]],
    preparo: "Cozinhe a sobrecoxa na pressão com água e sal por uns 15 min, desfie e refogue com cebola, alho e extrato. Esfrie, porcione em 100 g e congele." },
  { id: "cubo-pure", grupo: "Marmitas da semana: carboidrato", nome: "Cubos de purê de mandioca", rendimento: 8, pesoPorcao: "120 g", validadeDias: 90,
    ingredientes: [["mandioca-congelada", 1], ["manteiga", 0.1], ["leite-uht", 0.25]],
    preparo: "Cozinhe a mandioca até ficar bem macia, tire os fios do meio e amasse com manteiga e leite quente. Porcione em forminhas e congele." },
  { id: "cubo-arroz", grupo: "Marmitas da semana: carboidrato", nome: "Cubos de arroz branco", rendimento: 8, pesoPorcao: "100 g", validadeDias: 60,
    ingredientes: [["arroz-branco", 0.5], ["alho", 0.2], ["oleo", 0.02]],
    preparo: "Faça o arroz soltinho, espalhe numa assadeira para esfriar rápido (arroz morno parado é o maior risco), porcione e congele. Esquente com um pingo de água." },
  { id: "cubo-feijao", grupo: "Marmitas da semana: carboidrato", nome: "Cubos de feijão", rendimento: 8, pesoPorcao: "120 g", validadeDias: 90,
    ingredientes: [["feijao-carioca", 0.5], ["cebola", 0.1], ["alho", 0.3]],
    preparo: "Deixe o feijão de molho por algumas horas, cozinhe na pressão por uns 25 min e tempere com cebola e alho refogados. Esfrie e congele em porções." },
  { id: "cubo-legumes", grupo: "Marmitas da semana: legume", nome: "Brócolis e cenoura assados", rendimento: 6, pesoPorcao: "100 g", validadeDias: 60,
    ingredientes: [["brocolis", 1], ["cenoura-baby", 1], ["azeite", 0.05]],
    preparo: "Legumes congelados direto na air fryer com azeite e sal, 200 °C por uns 15 min, deixando al dente (no reaquecimento eles terminam). Esfrie, porcione e congele." }
];
