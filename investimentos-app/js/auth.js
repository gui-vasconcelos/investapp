// Sistema de Autenticação

let currentUser = null;

// Configurar provedor do Google
const googleProvider = new firebase.auth.GoogleAuthProvider();

// Observador de estado de autenticação
auth.onAuthStateChanged((user) => {
    if (user) {
        currentUser = user;
        // Criar ou atualizar documento do usuário
        createOrUpdateUser(user);
        // Redirecionar para dashboard se estiver na página de login
        if (window.location.pathname.includes('login.html')) {
            window.location.href = 'index.html';
        }
    } else {
        currentUser = null;
        // Redirecionar para login se não estiver autenticado
        if (!window.location.pathname.includes('login.html')) {
            window.location.href = 'login.html';
        }
    }
});

// Login com Google
async function loginWithGoogle() {
    try {
        const result = await auth.signInWithPopup(googleProvider);
        return result.user;
    } catch (error) {
        console.error('Erro no login:', error);
        throw error;
    }
}

// Logout
async function logout() {
    try {
        await auth.signOut();
    } catch (error) {
        console.error('Erro no logout:', error);
        throw error;
    }
}

// Criar ou atualizar usuário no Firestore
async function createOrUpdateUser(user) {
    try {
        const userRef = db.collection('users').doc(user.uid);
        const userDoc = await userRef.get();

        if (!userDoc.exists) {
            // Criar novo usuário
            await userRef.set({
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL,
                familyId: null,
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        } else {
            // Atualizar última atividade
            await userRef.update({
                lastLoginAt: firebase.firestore.FieldValue.serverTimestamp()
            });
        }
    } catch (error) {
        console.error('Erro ao criar/atualizar usuário:', error);
    }
}

// Obter usuário atual
function getCurrentUser() {
    return currentUser;
}

// Verificar se usuário está autenticado
function isAuthenticated() {
    return currentUser !== null;
}

// Obter ou criar família do usuário
async function getOrCreateFamily() {
    const user = getCurrentUser();
    if (!user) return null;

    try {
        const userDoc = await db.collection('users').doc(user.uid).get();
        const userData = userDoc.data();

        // Se já tem familyId, retornar
        if (userData.familyId) {
            return userData.familyId;
        }

        // Criar nova família
        const familyRef = await db.collection('families').add({
            name: `Família ${user.displayName || user.email.split('@')[0]}`,
            members: [user.uid],
            createdBy: user.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });

        // Atualizar usuário com familyId
        await db.collection('users').doc(user.uid).update({
            familyId: familyRef.id
        });

        return familyRef.id;
    } catch (error) {
        console.error('Erro ao obter/criar família:', error);
        return null;
    }
}

// Convidar membro para família
async function inviteFamilyMember(email) {
    const user = getCurrentUser();
    if (!user) throw new Error('Usuário não autenticado');

    try {
        let userDoc = await db.collection('users').doc(user.uid).get();
        let familyId = userDoc.data()?.familyId;

        // Se não tem família, criar uma automaticamente
        if (!familyId) {
            familyId = await getOrCreateFamily();
            if (!familyId) {
                throw new Error('Erro ao criar família');
            }
        }

        // Buscar usuário pelo email
        const usersSnapshot = await db.collection('users').where('email', '==', email).get();

        if (usersSnapshot.empty) {
            throw new Error('Usuário não encontrado. A pessoa precisa fazer login primeiro.');
        }

        const targetUserDoc = usersSnapshot.docs[0];
        const targetUserId = targetUserDoc.id;
        const targetUserData = targetUserDoc.data();

        // Se o usuário já está nesta família, não fazer nada
        if (targetUserData.familyId === familyId) {
            throw new Error('Este usuário já está nesta família');
        }

        // Se o usuário está em outra família, removê-lo da família antiga
        if (targetUserData.familyId) {
            await db.collection('families').doc(targetUserData.familyId).update({
                members: firebase.firestore.FieldValue.arrayRemove(targetUserId)
            });
        }

        // Adicionar à nova família
        await db.collection('families').doc(familyId).update({
            members: firebase.firestore.FieldValue.arrayUnion(targetUserId)
        });

        // Atualizar usuário convidado
        await db.collection('users').doc(targetUserId).update({
            familyId: familyId
        });

        return true;
    } catch (error) {
        console.error('Erro ao convidar membro:', error);
        throw error;
    }
}

// Obter membros da família
async function getFamilyMembers() {
    const user = getCurrentUser();
    if (!user) return [];

    try {
        const userDoc = await db.collection('users').doc(user.uid).get();
        const userData = userDoc.data();

        if (!userData) {
            console.error('Dados do usuário não encontrados');
            return [];
        }

        const familyId = userData.familyId;

        // Se não tem família, criar uma automaticamente
        if (!familyId) {
            const newFamilyId = await getOrCreateFamily();
            if (newFamilyId) {
                // Retornar apenas o usuário atual
                return [{
                    id: user.uid,
                    uid: user.uid,
                    email: user.email,
                    displayName: user.displayName,
                    photoURL: user.photoURL
                }];
            }
            return [];
        }

        const familyDoc = await db.collection('families').doc(familyId).get();

        // Verificar se o documento da família existe
        if (!familyDoc.exists) {
            console.error('Documento da família não encontrado');
            // Criar nova família
            await getOrCreateFamily();
            return [{
                id: user.uid,
                uid: user.uid,
                email: user.email,
                displayName: user.displayName,
                photoURL: user.photoURL
            }];
        }

        const familyData = familyDoc.data();
        const memberIds = familyData?.members || [];

        const members = await Promise.all(
            memberIds.map(async (memberId) => {
                const memberDoc = await db.collection('users').doc(memberId).get();
                if (memberDoc.exists) {
                    return { id: memberId, ...memberDoc.data() };
                }
                return null;
            })
        );

        // Filtrar membros nulos (caso algum documento não exista)
        return members.filter(m => m !== null);
    } catch (error) {
        console.error('Erro ao obter membros da família:', error);
        // Em caso de erro, retornar pelo menos o usuário atual
        return [{
            id: user.uid,
            uid: user.uid,
            email: user.email,
            displayName: user.displayName,
            photoURL: user.photoURL
        }];
    }
}
