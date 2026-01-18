# 💰 Controle de Investimentos

Aplicação web moderna para gestão de investimentos pessoais com sincronização em tempo real.

## 🚀 Funcionalidades

- ✅ **Dashboard Interativo** com estatísticas e gráficos
- 💼 **Gestão de Patrimônio** por categoria
- 💸 **Registro de Aportes e Resgates**
- 🎯 **Objetivos Financeiros** com prioridades e progresso
- 🔐 **Autenticação Multi-Usuário** (Google Sign-In)
- 📊 **Visualizações** com Chart.js
- 🔄 **Sincronização em Tempo Real** via Firebase
- 📱 **Design Responsivo**

## 📋 Pré-requisitos

1. Conta no [Firebase Console](https://console.firebase.google.com/)
2. Firebase CLI instalada: `npm install -g firebase-tools`

## ⚙️ Configuração

### 1. Criar Projeto no Firebase

1. Acesse [Firebase Console](https://console.firebase.google.com/)
2. Clique em "Adicionar projeto"
3. Nomeie o projeto (ex: "investimentos-app")
4. Siga o wizard de criação

### 2. Configurar Authentication

1. No menu lateral, vá em **Authentication**
2. Clique em "Começar"
3. Na aba "Sign-in method", habilite **Google**
4. Configure o email de suporte do projeto

### 3. Configurar Firestore Database

1. No menu lateral, vá em **Firestore Database**
2. Clique em "Criar banco de dados"
3. Escolha **Modo de teste** (ou modo de produção com as regras abaixo)
4. Selecione a localização (ex: southamerica-east1)

#### Regras de Segurança do Firestore

Após criar o database, vá em **Firestore Database** → **Regras** e substitua o conteúdo pelo arquivo [firestore.rules](firestore.rules):

> [!IMPORTANT]
> As regras incluem suporte para compartilhamento familiar. Copie todo o conteúdo do arquivo `firestore.rules` e cole no Firebase Console.


### 4. Obter Credenciais do Firebase

1. No Firebase Console, vá em **Configurações do Projeto** (ícone de engrenagem)
2. Na aba "Geral", em "Seus aplicativos", clique em **</>** (Web)
3. Registre o app (nome: "investimentos-web")
4. Copie as credenciais do `firebaseConfig`

### 5. Configurar o Projeto

Edite o arquivo `js/config.js` e substitua as credenciais:

```javascript
const firebaseConfig = {
  apiKey: "SUA_API_KEY",
  authDomain: "seu-projeto.firebaseapp.com",
  projectId: "seu-projeto-id",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123456789:web:abc123"
};
```

## 🏃 Executar Localmente

### Opção 1: Firebase Hosting (Recomendado)

```bash
# Fazer login no Firebase
firebase login

# Inicializar Firebase no diretório
cd investimentos-app
firebase init hosting

# Quando perguntado:
# - What do you want to use as your public directory? (Digite: .)
# - Configure as a single-page app? (Digite: N)
# - Set up automatic builds? (Digite: N)

# Servir localmente
firebase serve
```

Acesse: http://localhost:5000

### Opção 2: Servidor HTTP Simples

```bash
cd investimentos-app

# Python 3
python3 -m http.server 8000

# OU Node.js
npx http-server -p 8000
```

Acesse: http://localhost:8000

## 🚀 Deploy

### Deploy no Firebase Hosting (GRATUITO!)

```bash
cd investimentos-app

# Deploy
firebase deploy
```

Sua aplicação estará disponível em: `https://seu-projeto.web.app`

## 📱 Uso

1. **Login**: Acesse a URL e faça login com sua conta Google
2. **Adicionar Investimentos**: Vá em "Meu Patrimônio" e clique em "Novo Investimento"
3. **Registrar Aportes**: Vá em "Aportes e Resgates" e registre suas movimentações
4. **Criar Objetivos**: Vá em "Meus Objetivos" e defina suas metas financeiras
5. **Acompanhar Progresso**: O dashboard mostrará estatísticas e gráficos atualizados

## 🔐 Compartilhamento Familiar

A aplicação possui sistema de **compartilhamento familiar** integrado:

### Como Funciona

1. **Primeira pessoa login**: Ao fazer login, uma "família" é criada automaticamente  
2. **Segunda pessoa faz login**: Cria sua própria conta independente
3. **Convidar para família**:
   - Na sidebar, clique em **👥 Gerenciar Família**
   - Digite o email da sua esposa
   - Ela precisa ter feito login pelo menos uma vez
   - Após o convite, vocês verão os mesmos dados em tempo real!

### Vantagens

- ✅ Cada um tem sua própria conta Google
- ✅ Vocês veem os mesmos investimentos, aportes e objetivos
- ✅ Qualquer um pode adicionar/editar dados
- ✅ Sincron ização instantânea entre dispositivos

## 🎨 Categorias de Investimento

- Renda Fixa
- Ações
- Fundos Imobiliários
- Fundos de Investimento
- Previdência Privada
- Criptomoedas
- Reserva de Emergência
- Outros

## 📊 Estrutura do Projeto

```
investimentos-app/
├── index.html          # Dashboard principal
├── login.html          # Página de login
├── firebase.json       # Configuração do Firebase Hosting
├── css/
│   ├── style.css       # Design system
│   └── components.css  # Componentes reutilizáveis
└── js/
    ├── config.js       # Configuração Firebase
    ├── auth.js         # Sistema de autenticação
    ├── database.js     # Operações Firestore
    ├── dashboard.js    # Lógica do dashboard
    ├── patrimonio.js   # Gestão de investimentos
    ├── aportes.js      # Gestão de aportes
    ├── objetivos.js    # Gestão de objetivos
    ├── charts.js       # Gráficos Chart.js
    └── app.js          # Orquestração principal
```

## 🔧 Tecnologias

- **Frontend**: HTML5, CSS3, JavaScript ES6+
- **Backend/Database**: Firebase (Firestore + Authentication)
- **Visualizações**: Chart.js
- **Hospedagem**: Firebase Hosting

## 📄 Licença

Este projeto é de uso pessoal.

---

**Desenvolvido com ❤️ para gestão financeira familiar**
