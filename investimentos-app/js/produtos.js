// Mapeamento de Produtos e Categorias

// Definição dos produtos por categoria
const PRODUTOS_POR_CATEGORIA = {
    'Reserva': [
        'Poupança'
    ],
    'Renda Fixa': [
        'Tesouro Direto',
        'CDB',
        'CDI',
        'LCA',
        'Fundo de RF',
        'Debêntures'
    ],
    'Renda Variável': [
        'Ação',
        'ETF Nacional',
        'Fundo Multimercado',
        'Fundo Imobiliário',
        'FIIAgro',
        'ETF Estrangeiro',
        'Criptomoeda'
    ],
    'Previdência': [
        'Previdência CAIXA',
        'FUNPRESP'
    ]
};

// Lista plana de todos os produtos (para uso em dropdowns)
const PRODUTOS = Object.values(PRODUTOS_POR_CATEGORIA).flat();

// Mapeamento reverso: Produto → Categoria
const PRODUTO_PARA_CATEGORIA = {};
for (const [categoria, produtos] of Object.entries(PRODUTOS_POR_CATEGORIA)) {
    produtos.forEach(produto => {
        PRODUTO_PARA_CATEGORIA[produto] = categoria;
    });
}

// Função para obter a categoria de um produto
function getCategoriaFromProduto(produto) {
    return PRODUTO_PARA_CATEGORIA[produto] || 'Outros';
}

// Função para obter produtos de uma categoria
function getProdutosByCategoria(categoria) {
    return PRODUTOS_POR_CATEGORIA[categoria] || [];
}

// Manter compatibilidade com código antigo que usa CATEGORIAS
const CATEGORIAS = Object.keys(PRODUTOS_POR_CATEGORIA);
