// Operações do Firestore Database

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

        const investimento = {
            userId: user.uid,
            categoria: data.categoria,
            nome: data.nome,
            valorAtual: parseFloat(data.valorAtual),
            dataAquisicao: firebase.firestore.Timestamp.fromDate(new Date(data.dataAquisicao)),
            corretora: data.corretora || '',
            observacoes: data.observacoes || '',
            objetivoId: data.objetivoId,
            createdAt: firebase.firestore.FieldValue.serverTimestamp(),
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const docRef = await db.collection('investimentos').add(investimento);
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
        const querySnapshot = await db.collection('investimentos')
            .where('userId', 'in', userIds)
            .orderBy('createdAt', 'desc')
            .get();

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Erro ao buscar investimentos:', error);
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

        const aporte = {
            userId: user.uid,
            investimentoId: data.investimentoId,
            objetivoId: data.objetivoId,
            valor: parseFloat(data.valor),
            data: firebase.firestore.Timestamp.fromDate(new Date(data.data)),
            tipo: data.tipo || 'aporte',
            observacoes: data.observacoes || '',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };

        const docRef = await db.collection('aportes').add(aporte);

        // Atualizar valor do investimento se necessário
        if (data.atualizarValor) {
            const investimento = await db.collection('investimentos').doc(data.investimentoId).get();
            const valorAtual = investimento.data().valorAtual || 0;
            const novoValor = data.tipo === 'aporte'
                ? valorAtual + aporte.valor
                : valorAtual - aporte.valor;

            await updateInvestimento(data.investimentoId, { valorAtual: novoValor });
        }

        return { id: docRef.id, ...aporte };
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
async function getAportesByInvestimento(investimentoId) {
    try {
        const querySnapshot = await db.collection('aportes')
            .where('investimentoId', '==', investimentoId)
            .orderBy('data', 'desc')
            .get();

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Erro ao buscar aportes:', error);
        throw error;
    }
}

// Obter todos os aportes
async function getAllAportes() {
    try {
        const userIds = await getUserIds();
        const querySnapshot = await db.collection('aportes')
            .where('userId', 'in', userIds)
            .orderBy('data', 'desc')
            .get();

        return querySnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        }));
    } catch (error) {
        console.error('Erro ao buscar aportes:', error);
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
