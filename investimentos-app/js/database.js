// Operações do Firestore Database

// Obter ID da família do usuário
async function getUserFamilyId() {
    const user = getCurrentUser();
    if (!user) return null;

    try {
        const userDoc = await db.collection('users').doc(user.uid).get();
        return userDoc.data()?.familyId || null;
    } catch (error) {
        console.error('Erro ao obter familyId:', error);
        return null;
    }
}

// Obter userIds de todos os membros da família
async function getUserIds() {
    const user = getCurrentUser();
    if (!user) return [];

    try {
        // Obter familyId do usuário
        const userDoc = await db.collection('users').doc(user.uid).get();
        const familyId = userDoc.data()?.familyId;

        // Se não tem família, retornar apenas o próprio usuário
        if (!familyId) {
            return [user.uid];
        }

        // Buscar membros da família existente
        const familyDoc = await db.collection('families').doc(familyId).get();
        return familyDoc.data()?.members || [user.uid];
    } catch (error) {
        console.error('Erro ao obter userIds:', error);
        return [user.uid];
    }
}

// Obter usuários da família
async function getUsers() {
    try {
        const familyId = await getUserFamilyId();
        if (!familyId) return [];

        // Buscar usuários que têm este familyId
        const snapshot = await db.collection('users')
            .where('familyId', '==', familyId)
            .get();

        return snapshot.docs.map(doc => ({
            uid: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Erro ao buscar usuários:', error);
        return [];
    }
}

// ============ INVESTIMENTOS ============

// Criar novo investimento
async function createInvestimento(data) {
    try {
        const user = getCurrentUser();
        if (!user) throw new Error('Usuário não autenticado');

        // Validar que objetivo foi selecionado
        if (!data.objetivoId) {
            throw new Error('É necessário selecionar um objetivo para o investimento');
        }

        // Calcular categoria automaticamente se não fornecida
        const categoria = data.categoria || (typeof getCategoriaFromProduto === 'function'
            ? getCategoriaFromProduto(data.produto)
            : 'Outros');

        const investimento = {
            userId: user.uid,
            produto: data.produto,
            categoria: categoria,
            nome: data.nome,
            valorInvestido: parseFloat(data.valorAtual),  // Valor inicial investido
            valorMercado: parseFloat(data.valorAtual),    // Valor de mercado atual (começa igual)
            dataAquisicao: firebase.firestore.Timestamp.fromDate(new Date(data.dataAquisicao)),
            instituicao: data.instituicao || data.corretora || '',
            observacoes: data.observacoes || '',
            objetivoId: data.objetivoId,
            historicoValores: [{                          // Histórico de valores
                data: firebase.firestore.Timestamp.now(),
                valor: parseFloat(data.valorAtual)
            }],
            ultimaAtualizacaoValor: firebase.firestore.FieldValue.serverTimestamp(),
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };


        const docRef = await db.collection('investimentos').add(investimento);

        // Registrar "Aporte Inicial" automaticamente no histórico
        // Fazemos isso manualmente para não duplicar o saldo (já definido na criação)
        try {
            const aporteInicial = {
                userId: user.uid,
                nome: 'Aporte Inicial',
                produto: data.produto,
                categoria: categoria,
                objetivoId: data.objetivoId,
                investimentoId: docRef.id,
                valor: parseFloat(data.valorAtual),
                data: firebase.firestore.Timestamp.fromDate(new Date(data.dataAquisicao)),
                tipo: 'aporte',
                instituicao: data.instituicao || data.corretora || '',
                observacoes: 'Gerado automaticamente na criação do investimento',
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            await db.collection('aportes').add(aporteInicial);
        } catch (err) {
            console.error('Erro ao gerar aporte inicial:', err);
            // Não bloqueia a criação do investimento se falhar o histórico
        }

        return { id: docRef.id, ...investimento };
    } catch (error) {
        console.error('Erro ao criar investimento:', error);
        throw error;
    }
}

// Obter todos os investimentos
async function getInvestimentos() {
    try {
        const userIds = await getUserIds();
        // NOTA: Removido orderBy do Firestore para evitar erro de índice composto com 'in' query.
        // Ordenação feita no cliente.
        const querySnapshot = await db.collection('investimentos')
            .where('userId', 'in', userIds)
            .get({ source: 'server' });

        const investimentos = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Ordenar por data de criação (mais recentes primeiro)
        return investimentos.sort((a, b) => {
            const dateA = a.createdAt?.toDate() || new Date(0);
            const dateB = b.createdAt?.toDate() || new Date(0);
            return dateB - dateA;
        });
    } catch (error) {
        console.error('Erro ao buscar investimentos:', error);
        throw error;
    }
}


// Obter um investimento por ID
async function getInvestimentoById(id) {
    try {
        const doc = await db.collection('investimentos').doc(id).get();
        if (doc.exists) {
            return { id: doc.id, ...doc.data() };
        } else {
            return null;
        }
    } catch (error) {
        console.error('Erro ao buscar investimento:', error);
        throw error;
    }
}

// Atualizar investimento
async function updateInvestimento(id, data) {
    try {
        const updateData = {
            ...data,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        await db.collection('investimentos').doc(id).update(updateData);
        return true;
    } catch (error) {
        console.error('Erro ao atualizar investimento:', error);
        throw error;
    }
}

// Atualizar valor de mercado de um investimento (com histórico)
async function atualizarValorMercado(investimentoId, novoValor) {
    try {
        const docRef = db.collection('investimentos').doc(investimentoId);
        const doc = await docRef.get();

        if (!doc.exists) {
            throw new Error('Investimento não encontrado');
        }

        const investimento = doc.data();
        const historicoAtual = investimento.historicoValores || [];

        // Adicionar novo snapshot ao histórico
        const novoSnapshot = {
            data: firebase.firestore.Timestamp.now(),
            valor: parseFloat(novoValor)
        };

        await docRef.update({
            valorMercado: parseFloat(novoValor),
            historicoValores: [...historicoAtual, novoSnapshot],
            ultimaAtualizacaoValor: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        return true;
    } catch (error) {
        console.error('Erro ao atualizar valor de mercado:', error);
        throw error;
    }
}

// Atualizar valor de mercado de múltiplos investimentos
async function atualizarValoresMercadoEmLote(atualizacoes) {
    try {
        const batch = db.batch();
        const agora = firebase.firestore.Timestamp.now();

        for (const { id, novoValor } of atualizacoes) {
            const docRef = db.collection('investimentos').doc(id);
            const doc = await docRef.get();

            if (doc.exists) {
                const investimento = doc.data();
                const historicoAtual = investimento.historicoValores || [];

                batch.update(docRef, {
                    valorMercado: parseFloat(novoValor),
                    historicoValores: [...historicoAtual, { data: agora, valor: parseFloat(novoValor) }],
                    ultimaAtualizacaoValor: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
        }

        await batch.commit();
        return true;
    } catch (error) {
        console.error('Erro ao atualizar valores em lote:', error);
        throw error;
    }
}

// Calcular rentabilidade de um investimento
function calcularRentabilidade(valorInvestido, valorMercado) {
    if (!valorInvestido || valorInvestido === 0) return 0;
    return ((valorMercado - valorInvestido) / valorInvestido) * 100;
}

// Deletar investimento
async function deleteInvestimento(id) {
    try {
        await db.collection('investimentos').doc(id).delete();
        return true;
    } catch (error) {
        console.error('Erro ao deletar investimento:', error);
        throw error;
    }
}


// ============ APORTES ============

// Criar novo aporte
async function createAporte(data) {
    try {
        const user = getCurrentUser();
        if (!user) throw new Error('Usuário não autenticado');

        // Validar que objetivo foi selecionado
        if (!data.objetivoId) {
            throw new Error('É necessário selecionar um objetivo para o aporte');
        }

        // Validar que produto foi selecionado
        if (!data.produto) {
            throw new Error('É necessário selecionar um produto para o aporte');
        }

        const aporte = {
            userId: user.uid,
            nome: data.nome,
            produto: data.produto,
            categoria: data.categoria,
            objetivoId: data.objetivoId,
            investimentoId: data.investimentoId || null, // Link opcional
            valor: parseFloat(data.valor),
            data: firebase.firestore.Timestamp.fromDate(new Date(data.data)),
            tipo: data.tipo || 'aporte',
            instituicao: data.instituicao || '',
            observacoes: data.observacoes || '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const batch = db.batch();
        const aporteRef = db.collection('aportes').doc();
        batch.set(aporteRef, aporte);

        // Se vinculado a um investimento, atualizar saldos
        if (data.investimentoId) {
            const invRef = db.collection('investimentos').doc(data.investimentoId);
            const invDoc = await invRef.get();

            if (invDoc.exists) {
                const invData = invDoc.data();
                const valorAporte = parseFloat(data.valor);
                const isAporte = (data.tipo || 'aporte') === 'aporte';

                // Atualizar Valor Investido
                let novoValorInvestido = parseFloat(invData.valorInvestido || 0);
                if (isAporte) novoValorInvestido += valorAporte;
                else novoValorInvestido -= valorAporte;

                // Atualizar Valor de Mercado (Assumindo impacto imediato)
                let novoValorMercado = parseFloat(invData.valorMercado || 0);
                if (isAporte) novoValorMercado += valorAporte;
                else novoValorMercado -= valorAporte;

                // Registrar no histórico de valores
                const historico = invData.historicoValores || [];
                historico.push({
                    data: firebase.firestore.Timestamp.fromDate(new Date(data.data)),
                    valor: novoValorMercado,
                    tipo: isAporte ? 'aporte' : 'resgate'
                });

                batch.update(invRef, {
                    valorInvestido: novoValorInvestido,
                    valorMercado: novoValorMercado,
                    historicoValores: historico,
                    ultimaAtualizacaoValor: firebase.firestore.FieldValue.serverTimestamp(),
                    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
            }
        }

        await batch.commit();

        return { id: aporteRef.id, ...aporte };
    } catch (error) {
        console.error('Erro ao criar aporte:', error);
        throw error;
    }
}

// Atualizar aporte
async function updateAporte(id, data) {
    try {
        const updateData = {
            ...data,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        await db.collection('aportes').doc(id).update(updateData);
        return true;
    } catch (error) {
        console.error('Erro ao atualizar aporte:', error);
        throw error;
    }
}

// Obter aportes de um investimento
// Obter aportes de um investimento
async function getAportesByInvestimento(investimentoId) {
    try {
        // Reutilizar getAllAportes para garantir conformidade com regras de segurança (userId)
        // e evitar necessidade de index composto (investimentoId + userId)
        const todosAportes = await getAllAportes();

        // Filtrar em memória pelo investimento desejado (garantindo comparação de string)
        return todosAportes.filter(a => String(a.investimentoId) === String(investimentoId));
    } catch (error) {
        console.error('Erro ao buscar aportes do investimento:', error);
        throw error;
    }
}

// Obter todos os aportes
async function getAllAportes() {
    try {
        const userIds = await getUserIds();
        // NOTA: Removido orderBy do Firestore para evitar erro de índice.
        const querySnapshot = await db.collection('aportes')
            .where('userId', 'in', userIds)
            .get();

        const aportes = querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));

        // Ordenar por data (mais recentes primeiro)
        return aportes.sort((a, b) => {
            // Suporte para Timestamp do Firestore ou datas string/Date
            const dateA = a.data?.toDate ? a.data.toDate() : new Date(a.data);
            const dateB = b.data?.toDate ? b.data.toDate() : new Date(b.data);
            return dateB - dateA;
        });
    } catch (error) {
        console.error('Erro ao buscar aportes:', error);
        throw error;
    }
}

// Deletar aporte
async function deleteAporte(id) {
    try {
        const docRef = db.collection('aportes').doc(id);
        const doc = await docRef.get();

        if (doc.exists) {
            const data = doc.data();

            // Se vinculado a investimento, reverter saldo
            if (data.investimentoId) {
                const invRef = db.collection('investimentos').doc(data.investimentoId);
                const invDoc = await invRef.get();

                if (invDoc.exists) {
                    const invData = invDoc.data();
                    const valor = parseFloat(data.valor);
                    const isAporte = (data.tipo || 'aporte') === 'aporte';

                    // Lógica Inversa: Se deletei um Aporte, SUBTRAIO do saldo. Se deletei Resgate, SOMO.
                    let novoValorInvestido = parseFloat(invData.valorInvestido || 0);
                    let novoValorMercado = parseFloat(invData.valorMercado || 0);

                    if (isAporte) {
                        novoValorInvestido -= valor;
                        novoValorMercado -= valor;
                    } else {
                        novoValorInvestido += valor;
                        novoValorMercado += valor;
                    }

                    await invRef.update({
                        valorInvestido: novoValorInvestido,
                        valorMercado: novoValorMercado,
                        ultimaAtualizacaoValor: firebase.firestore.FieldValue.serverTimestamp()
                    });
                }
            }
        }

        await db.collection('aportes').doc(id).delete();
        return true;
    } catch (error) {
        console.error('Erro ao deletar aporte:', error);
        throw error;
    }
}


// ============ OBJETIVOS ============

// Criar novo objetivo
async function createObjetivo(data) {
    try {
        const user = getCurrentUser();
        if (!user) throw new Error('Usuário não autenticado');

        const objetivo = {
            userId: user.uid,
            nome: data.nome,
            valorAlvo: parseFloat(data.valorAlvo),
            prazo: firebase.firestore.Timestamp.fromDate(new Date(data.prazo)),
            prioridade: data.prioridade || 'media',
            cor: data.cor || '#3B82F6',
            icone: data.icone || '🎯',
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const docRef = await db.collection('objetivos').add(objetivo);
        return { id: docRef.id, ...objetivo };
    } catch (error) {
        console.error('Erro ao criar objetivo:', error);
        throw error;
    }
}

// Obter todos os objetivos
async function getObjetivos() {
    try {
        const userIds = await getUserIds();
        const querySnapshot = await db.collection('objetivos')
            .where('userId', 'in', userIds)
            .orderBy('prazo', 'asc')
            .get();

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Erro ao buscar objetivos:', error);
        throw error;
    }
}

// Atualizar objetivo
async function updateObjetivo(id, data) {
    try {
        const updateData = {
            ...data,
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        await db.collection('objetivos').doc(id).update(updateData);
        return true;
    } catch (error) {
        console.error('Erro ao atualizar objetivo:', error);
        throw error;
    }
}

// Deletar objetivo
async function deleteObjetivo(id) {
    try {
        await db.collection('objetivos').doc(id).delete();
        return true;
    } catch (error) {
        console.error('Erro ao deletar objetivo:', error);
        throw error;
    }
}

// ============ CONFIGURAÇÕES ============

// Valores padrão para configurações (por produto)
// Previdência não está incluída pois possui aportes obrigatórios
const CONFIGURACOES_PADRAO = {
    inflacaoAnual: 4.5,
    selicAnual: 10.75,
    porcentagensIdeais: {
        // Reserva (5%)
        'Poupança': 5,
        // Renda Fixa (45%)
        'Tesouro Direto': 15,
        'CDB': 10,
        'CDI': 5,
        'LCA': 5,
        'Fundo de RF': 5,
        'Debêntures': 5,
        // Renda Variável (50%)
        'Ação': 15,
        'ETF Nacional': 10,
        'Fundo Multimercado': 5,
        'Fundo Imobiliário': 10,
        'FIIAgro': 5,
        'ETF Estrangeiro': 5,
        'Criptomoeda': 5
    },
    metaAportesMensal: 0
};



// Buscar configurações da família
async function getConfiguracoes(familyId) {
    try {
        if (!familyId) {
            console.warn('familyId não fornecido para getConfiguracoes');
            return CONFIGURACOES_PADRAO;
        }

        const doc = await db.collection('configuracoes').doc(familyId).get();

        if (doc.exists) {
            return {
                id: doc.id,
                ...doc.data()
            };
        } else {
            return CONFIGURACOES_PADRAO;
        }
    } catch (error) {
        console.error('Erro ao buscar configurações:', error);
        return CONFIGURACOES_PADRAO;
    }
}

// Salvar configurações da família
async function salvarConfiguracoes(familyId, configuracoes) {
    try {
        if (!familyId) {
            throw new Error('familyId é obrigatório');
        }

        const user = auth.currentUser;
        if (!user) {
            throw new Error('Usuário não autenticado');
        }

        const agora = firebase.firestore.FieldValue.serverTimestamp();
        const doc = await db.collection('configuracoes').doc(familyId).get();

        const dadosParaSalvar = {
            familyId,
            inflacaoAnual: configuracoes.inflacaoAnual,
            selicAnual: configuracoes.selicAnual,
            porcentagensIdeais: configuracoes.porcentagensIdeais,
            metaAportesMensal: configuracoes.metaAportesMensal || 0,
            atualizadoEm: agora,
            atualizadoPor: user.uid
        };

        if (!doc.exists) {
            dadosParaSalvar.criadoEm = agora;
            await db.collection('configuracoes').doc(familyId).set(dadosParaSalvar);
        } else {
            await db.collection('configuracoes').doc(familyId).update(dadosParaSalvar);
        }

        return true;
    } catch (error) {
        console.error('Erro ao salvar configurações:', error);
        throw error;
    }
}

// Resetar configurações para valores padrão
async function resetConfiguracoes(familyId) {
    try {
        if (!familyId) {
            throw new Error('familyId é obrigatório');
        }

        await salvarConfiguracoes(familyId, CONFIGURACOES_PADRAO);
        return true;
    } catch (error) {
        console.error('Erro ao resetar configurações:', error);
        throw error;
    }
}

// ============ UTILITÁRIOS ============

// Escutar mudanças em tempo real
async function listenToCollection(collectionName, callback) {
    const userIds = await getUserIds();
    if (userIds.length === 0) return () => { };

    return db.collection(collectionName)
        .where('userId', 'in', userIds)
        .onSnapshot((snapshot) => {
            const items = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            callback(items);
        });
}

// ============ MIGRAÇÃO / REPARO ============

// Gerar aportes iniciais faltantes (Migração)
async function generateMissingInitialAportes() {
    try {
        const user = getCurrentUser();
        if (!user) return;

        console.log('Verificando aportes iniciais faltantes...');

        const investimentos = await getInvestimentos();
        const aportes = await getAllAportes();

        const batch = db.batch();
        let count = 0;

        for (const inv of investimentos) {
            // Filtrar aportes deste investimento
            const invAportes = aportes.filter(a => String(a.investimentoId) === String(inv.id));

            // Calcular total já registrado no histórico
            const totalRegistrado = invAportes.reduce((sum, a) => {
                const val = parseFloat(a.valor || 0);
                return (a.tipo === 'aporte') ? sum + val : sum - val;
            }, 0);

            // Valor que DEVERIA constar (Valor Investido Oficial)
            // IMPORTANTE: Fallback para valorAtual se valorInvestido não existir (legado)
            const valorInvestido = parseFloat(inv.valorInvestido || inv.valorAtual || 0);

            // Diferença (Histórico Faltante)
            // Usamos uma margem de erro pequena para float (0.10)
            const diferenca = valorInvestido - totalRegistrado;

            // Se a diferença for positiva e significativa, falta registrar aportes
            if (diferenca > 0.10) {
                console.log(`Gerando aporte inicial para ${inv.nome}: Faltam R$${diferenca.toFixed(2)}`);

                // Criar aporte inicial com a DIFERENÇA
                const aporteRef = db.collection('aportes').doc();
                // Tenta usar data de aquisição, senão usa data atual
                let dataAquisicao = inv.dataAquisicao?.toDate ? inv.dataAquisicao.toDate() : new Date();

                const novoAporte = {
                    userId: inv.userId,
                    nome: 'Aporte Inicial (Ajuste)',
                    produto: inv.produto || 'Investimento',
                    categoria: inv.categoria || 'Outros',
                    objetivoId: inv.objetivoId || '',
                    investimentoId: inv.id,
                    valor: parseFloat(diferenca.toFixed(2)), // Arredondar para 2 casas
                    data: firebase.firestore.Timestamp.fromDate(dataAquisicao),
                    tipo: 'aporte',
                    instituicao: inv.instituicao || inv.corretora || '',
                    observacoes: 'Gerado automaticamente para conciliar saldo investido',
                    createdAt: firebase.firestore.FieldValue.serverTimestamp()
                };

                batch.set(aporteRef, novoAporte);
                count++;
            }
        }

        if (count > 0) {
            await batch.commit();
            console.log(`Migração concluída: ${count} aportes iniciais gerados.`);
            return count;
        } else {
            console.log('Nenhum aporte inicial pendente.');
            return 0;
        }

    } catch (error) {
        console.error('Erro na migração de aportes:', error);
        return false;
    }
}
