require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sql = require('mssql');
const mysql = require('mysql2/promise');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3001;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:8080';
const API_KEY = process.env.API_KEY || 'dashflow_erp_secret_token_123456';

// SQLite database path
const SQLITE_FILE = process.env.SQLITE_FILE || 'dashflow.db';
const sqliteDbPath = path.resolve(__dirname, SQLITE_FILE);

// Global persistent SQLite handle
let sqliteDb = null;

// Dynamic database configuration (loaded from SQLite, falls back to .env)
let activeDbConfig = {
  dbType: process.env.DB_TYPE || 'mssql', // Default to SQL Server for production
  // MySQL settings
  mysqlHost: process.env.MYSQL_HOST || 'localhost',
  mysqlPort: process.env.MYSQL_PORT || '3306',
  mysqlName: process.env.MYSQL_NAME || 'dashflow_db',
  mysqlUser: process.env.MYSQL_USER || 'root',
  mysqlPass: process.env.MYSQL_PASS || '',
  // SQL Server (MSSQL) settings
  mssqlHost: process.env.DB_HOST || 'localhost',
  mssqlPort: process.env.DB_PORT || '1433',
  mssqlName: process.env.DB_NAME || 'DashFlowTeste',
  mssqlUser: process.env.DB_USER || 'sa',
  mssqlPass: process.env.DB_PASS || ''
};

// Panel administrator credentials for login validation (STRICTLY loaded from secure .env)
const ADMIN_USER = process.env.ADMIN_USER;
const ADMIN_PASS = process.env.ADMIN_PASS;

if (!ADMIN_USER || !ADMIN_PASS) {
  console.error('\n=================================================');
  console.error('✗ ERRO CRÍTICO DE SEGURANÇA:');
  console.error('As variáveis ADMIN_USER e ADMIN_PASS não estão configuradas no .env!');
  console.error('Por favor, configure-as antes de inicializar o servidor.');
  console.error('=================================================\n');
  process.exit(1);
}

// CORS Security Configuration
app.use(cors({
  origin: FRONTEND_URL,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
  credentials: true
}));

app.use(express.json());

// Helper: Establish dynamic MySQL connection pool on the fly
async function getMysqlConnection() {
  return await mysql.createConnection({
    host: activeDbConfig.mysqlHost,
    port: parseInt(activeDbConfig.mysqlPort) || 3306,
    database: activeDbConfig.mysqlName,
    user: activeDbConfig.mysqlUser,
    password: activeDbConfig.mysqlPass,
    connectTimeout: 5000
  });
}

// Helper: SQL Server Connection Configuration on the fly
function getMssqlConfig() {
  return {
    server: activeDbConfig.mssqlHost,
    port: parseInt(activeDbConfig.mssqlPort) || 1433,
    database: activeDbConfig.mssqlName,
    user: activeDbConfig.mssqlUser,
    password: activeDbConfig.mssqlPass,
    options: {
      encrypt: false,
      trustServerCertificate: true,
      enableArithAbort: true
    },
    connectionTimeout: 5000,
    requestTimeout: 15000
  };
}

// Helper: Establish dynamic SQL Server connection pool on the fly
async function getMssqlPool() {
  const pool = new sql.ConnectionPool(getMssqlConfig());
  await pool.connect();
  return pool;
}

// -----------------------------------------------------------------
// SQLITE VAULT INITIALIZATION (STRICTLY SYSTEM CONNECTION SETTINGS)
// -----------------------------------------------------------------
function initSqliteDb() {
  return new Promise((resolve, reject) => {
    console.log(`[SQLite] Inicializando conexão persistente: ${sqliteDbPath}...`);
    
    sqliteDb = new sqlite3.Database(sqliteDbPath, (err) => {
      if (err) return reject(err);
      
      sqliteDb.serialize(() => {
        // Create Configuration table to store connection details safely on the server
        sqliteDb.run(`CREATE TABLE IF NOT EXISTS Configuracao (
          Chave TEXT PRIMARY KEY,
          Valor TEXT NOT NULL
        )`);

        // Load dynamic configuration from SQLite vault
        sqliteDb.all("SELECT Chave, Valor FROM Configuracao", [], (configErr, rows) => {
          if (!configErr && rows) {
            rows.forEach(row => {
              if (row.Chave === 'DB_TYPE') activeDbConfig.dbType = row.Valor;
              
              if (row.Chave === 'MYSQL_HOST') activeDbConfig.mysqlHost = row.Valor;
              if (row.Chave === 'MYSQL_PORT') activeDbConfig.mysqlPort = row.Valor;
              if (row.Chave === 'MYSQL_NAME') activeDbConfig.mysqlName = row.Valor;
              if (row.Chave === 'MYSQL_USER') activeDbConfig.mysqlUser = row.Valor;
              if (row.Chave === 'MYSQL_PASS') activeDbConfig.mysqlPass = row.Valor;
              
              if (row.Chave === 'MSSQL_HOST') activeDbConfig.mssqlHost = row.Valor;
              if (row.Chave === 'MSSQL_PORT') activeDbConfig.mssqlPort = row.Valor;
              if (row.Chave === 'MSSQL_NAME') activeDbConfig.mssqlName = row.Valor;
              if (row.Chave === 'MSSQL_USER') activeDbConfig.mssqlUser = row.Valor;
              if (row.Chave === 'MSSQL_PASS') activeDbConfig.mssqlPass = row.Valor;
            });
            console.log(`[Configuração Vault] Credenciais SQL Server/MySQL carregadas do SQLite seguro.`);
          }
          console.log("[SQLite] ✓ Conexão persistente de configurações carregada. Zero dados comerciais locais.");
          resolve(true);
        });
      });
    });
  });
}

// -----------------------------------------------------------------
// PUBLIC ROUTE: User Authentication (Login)
// -----------------------------------------------------------------
app.post('/auth/login', (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ 
      success: false, 
      message: 'Usuário e senha são obrigatórios para acesso.' 
    });
  }

  if (username === ADMIN_USER && password === ADMIN_PASS) {
    console.log(`[Segurança] Sessão administrativa iniciada para: '${username}'`);
    return res.json({
      success: true,
      token: API_KEY,
      user: {
        name: 'Administrador DashFlow',
        role: 'administrador'
      }
    });
  } else {
    console.warn(`[Segurança] Falha de login para o usuário '${username}' vinda do IP ${req.ip}`);
    return res.status(401).json({
      success: false,
      message: 'Usuário ou senha incorretos.'
    });
  }
});

// -----------------------------------------------------------------
// MIDDLEWARE: API Key Authentication (Protects all routes below)
// -----------------------------------------------------------------
function requireApiKey(req, res, next) {
  const key = req.headers['x-api-key'];
  if (!key || key !== API_KEY) {
    console.warn(`[Aviso de Segurança] Tentativa de acesso não autorizada vinda de ${req.ip}`);
    return res.status(401).json({ 
      success: false, 
      message: 'Acesso não autorizado. Chave de API inválida ou ausente.' 
    });
  }
  next();
}

app.use(requireApiKey);

// -----------------------------------------------------------------
// VAULT ENDPOINTS: GET and POST dynamic database settings
// -----------------------------------------------------------------
app.get('/config/database', (req, res) => {
  // Mask the password for client safety
  const safeConfig = {
    dbType: activeDbConfig.dbType,
    mysqlHost: activeDbConfig.mysqlHost,
    mysqlPort: activeDbConfig.mysqlPort,
    mysqlName: activeDbConfig.mysqlName,
    mysqlUser: activeDbConfig.mysqlUser,
    mysqlPass: activeDbConfig.mysqlPass ? '********' : '',
    mssqlHost: activeDbConfig.mssqlHost,
    mssqlPort: activeDbConfig.mssqlPort,
    mssqlName: activeDbConfig.mssqlName,
    mssqlUser: activeDbConfig.mssqlUser,
    mssqlPass: activeDbConfig.mssqlPass ? '********' : ''
  };
  res.json(safeConfig);
});

app.post('/config/database', (req, res) => {
  const { 
    dbType, 
    mysqlHost, mysqlPort, mysqlName, mysqlUser, mysqlPass,
    mssqlHost, mssqlPort, mssqlName, mssqlUser, mssqlPass 
  } = req.body;

  if (!dbType) {
    return res.status(400).json({ success: false, message: 'O tipo do banco de dados é obrigatório.' });
  }

  // Update dynamic cache configuration in memory
  activeDbConfig.dbType = dbType;
  
  if (mysqlHost) activeDbConfig.mysqlHost = mysqlHost;
  if (mysqlPort) activeDbConfig.mysqlPort = mysqlPort;
  if (mysqlName) activeDbConfig.mysqlName = mysqlName;
  if (mysqlUser) activeDbConfig.mysqlUser = mysqlUser;
  if (mysqlPass && mysqlPass !== '********') activeDbConfig.mysqlPass = mysqlPass;
  
  if (mssqlHost) activeDbConfig.mssqlHost = mssqlHost;
  if (mssqlPort) activeDbConfig.mssqlPort = mssqlPort;
  if (mssqlName) activeDbConfig.mssqlName = mssqlName;
  if (mssqlUser) activeDbConfig.mssqlUser = mssqlUser;
  if (mssqlPass && mssqlPass !== '********') activeDbConfig.mssqlPass = mssqlPass;

  // Write changes persistently to SQLite configuration vault
  sqliteDb.serialize(() => {
    const stmt = sqliteDb.prepare("INSERT OR REPLACE INTO Configuracao (Chave, Valor) VALUES (?, ?)");
    stmt.run("DB_TYPE", activeDbConfig.dbType);
    
    stmt.run("MYSQL_HOST", activeDbConfig.mysqlHost);
    stmt.run("MYSQL_PORT", activeDbConfig.mysqlPort.toString());
    stmt.run("MYSQL_NAME", activeDbConfig.mysqlName);
    stmt.run("MYSQL_USER", activeDbConfig.mysqlUser);
    stmt.run("MYSQL_PASS", activeDbConfig.mysqlPass);
    
    stmt.run("MSSQL_HOST", activeDbConfig.mssqlHost);
    stmt.run("MSSQL_PORT", activeDbConfig.mssqlPort.toString());
    stmt.run("MSSQL_NAME", activeDbConfig.mssqlName);
    stmt.run("MSSQL_USER", activeDbConfig.mssqlUser);
    stmt.run("MSSQL_PASS", activeDbConfig.mssqlPass);
    
    stmt.finalize((err) => {
      if (err) {
        console.error("✗ Falha ao salvar configurações no banco SQLite:", err.message);
        return res.status(500).json({ success: false, message: 'Erro ao salvar configurações no cofre SQLite do servidor.' });
      }
      console.log(`[Configuração Vault] Banco de dados atualizado com sucesso. Tipo ativo: ${activeDbConfig.dbType.toUpperCase()}`);
      res.json({
        success: true,
        message: 'Configurações de banco de dados gravadas com segurança no SQLite e ativas em memória!'
      });
    });
  });
});

// Helper check function for dynamic database selection
function checkDbConfig(req, res, next) {
  if (activeDbConfig.dbType === 'sqlite') return next();
  
  if (activeDbConfig.dbType === 'mysql') {
    if (!activeDbConfig.mysqlHost || !activeDbConfig.mysqlUser) {
      return res.status(500).json({ 
        success: false, 
        message: 'Configuração do MySQL incompleta no painel do servidor.' 
      });
    }
  } else if (activeDbConfig.dbType === 'mssql') {
    if (!activeDbConfig.mssqlHost || !activeDbConfig.mssqlUser) {
      return res.status(500).json({ 
        success: false, 
        message: 'Configuração do SQL Server incompleta no painel do servidor.' 
      });
    }
  }
  next();
}

// POST /test-connection
app.post('/test-connection', checkDbConfig, async (req, res) => {
  if (activeDbConfig.dbType === 'sqlite') {
    if (sqliteDb) {
      console.log('✓ Conexão com SQLite validada com sucesso!');
      res.json({ 
        success: true, 
        message: `Conexão bem-sucedida com banco de dados local SQLite (dashflow.db)!` 
      });
    } else {
      res.status(500).json({ 
        success: false, 
        message: 'Banco de dados SQLite não foi inicializado corretamente.' 
      });
    }
  } else if (activeDbConfig.dbType === 'mysql') {
    // MySQL connection test on active config
    let connection = null;
    try {
      console.log(`[Seguro] Testando conexão com MySQL via Vault: ${activeDbConfig.mysqlHost}:${activeDbConfig.mysqlPort}...`);
      connection = await getMysqlConnection();
      console.log('✓ Conexão com MySQL estabelecida com sucesso!');
      res.json({ 
        success: true, 
        message: `Conexão bem-sucedida com o banco MySQL ${activeDbConfig.mysqlName}!` 
      });
    } catch (error) {
      console.error('✗ Falha na conexão com MySQL:', error.message);
      res.status(500).json({ 
        success: false, 
        message: `Erro ao conectar no MySQL: ${error.message}` 
      });
    } finally {
      if (connection) await connection.end();
    }
  } else if (activeDbConfig.dbType === 'mssql') {
    // SQL Server connection test on active config
    const sqlConfig = getMssqlConfig();
    let pool = null;
    try {
      console.log(`[Seguro] Testando conexão com SQL Server via Vault: ${activeDbConfig.mssqlHost}:${activeDbConfig.mssqlPort}...`);
      pool = await getMssqlPool();
      console.log('✓ Conexão com SQL Server estabelecida com sucesso!');
      res.json({ 
        success: true, 
        message: `Conexão bem-sucedida com o banco SQL Server ${activeDbConfig.mssqlName}!` 
      });
    } catch (error) {
      console.error('✗ Falha na conexão com SQL Server:', error.message);
      res.status(500).json({ 
        success: false, 
        message: `Erro ao conectar no SQL Server: ${error.message}` 
      });
    } finally {
      if (pool) await pool.close();
    }
  }
});

// GET /dashboard/stats
app.get('/dashboard/stats', checkDbConfig, async (req, res) => {
  const query = `
    SELECT 
      COUNT(IdentificadorDocumento) AS totalVendas,
      COALESCE(SUM(ValorTotal), 0) AS totalGanhos,
      COALESCE(SUM(ValorTotal * 0.3), 0) AS totalLucros
    FROM Documento
  `;

  if (activeDbConfig.dbType === 'sqlite') {
    return res.json({
      totalVendas: 0,
      totalGanhos: 0,
      totalLucros: 0
    });
  } else if (activeDbConfig.dbType === 'mysql') {
    let connection = null;
    try {
      connection = await getMysqlConnection();
      const [rows] = await connection.execute(query);
      const row = rows[0];
      res.json({
        totalVendas: row.totalVendas || 0,
        totalGanhos: row.totalGanhos || 0,
        totalLucros: row.totalLucros || 0
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (connection) await connection.end();
    }
  } else if (activeDbConfig.dbType === 'mssql') {
    let pool = null;
    try {
      pool = await getMssqlPool();
      const result = await pool.request().query(query);
      const row = result.recordset[0];
      res.json({
        totalVendas: row.totalVendas || 0,
        totalGanhos: row.totalGanhos || 0,
        totalLucros: row.totalLucros || 0
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (pool) await pool.close();
    }
  }
});

// GET /dashboard/ganhos
app.get('/dashboard/ganhos', checkDbConfig, async (req, res) => {
  if (activeDbConfig.dbType === 'sqlite') {
    return res.json([]);
  } else if (activeDbConfig.dbType === 'mysql') {
    const query = `
      SELECT 
        DATE_FORMAT(DataEmissao, '%d/%m') AS date,
        SUM(ValorTotal) AS ganhos,
        SUM(ValorTotal * 0.3) AS lucros
      FROM Documento
      GROUP BY DATE_FORMAT(DataEmissao, '%d/%m'), DataEmissao
      ORDER BY DataEmissao DESC
      LIMIT 10
    `;
    let connection = null;
    try {
      connection = await getMysqlConnection();
      const [rows] = await connection.execute(query);
      const chartData = rows.map(row => ({
        date: row.date,
        ganhos: row.ganhos || 0,
        lucros: row.lucros || 0
      })).reverse();
      res.json(chartData);
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (connection) await connection.end();
    }
  } else if (activeDbConfig.dbType === 'mssql') {
    const query = `
      SELECT TOP 10
        FORMAT(DataEmissao, 'dd/MM') AS date,
        SUM(ValorTotal) AS ganhos,
        SUM(ValorTotal * 0.3) AS lucros
      FROM Documento
      GROUP BY FORMAT(DataEmissao, 'dd/MM'), DataEmissao
      ORDER BY DataEmissao DESC
    `;
    let pool = null;
    try {
      pool = await getMssqlPool();
      const result = await pool.request().query(query);
      const chartData = result.recordset.map(row => ({
        date: row.date,
        ganhos: row.ganhos || 0,
        lucros: row.lucros || 0
      })).reverse();
      res.json(chartData);
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (pool) await pool.close();
    }
  }
});

// GET /dashboard/lucros
app.get('/dashboard/lucros', checkDbConfig, async (req, res) => {
  if (activeDbConfig.dbType === 'sqlite') {
    return res.json([]);
  } else if (activeDbConfig.dbType === 'mysql') {
    const query = `
      SELECT 
        DATE_FORMAT(DataEmissao, '%d/%m') AS date,
        SUM(ValorTotal) AS ganhos,
        SUM(ValorTotal * 0.3) AS lucros
      FROM Documento
      GROUP BY DATE_FORMAT(DataEmissao, '%d/%m'), DataEmissao
      ORDER BY DataEmissao DESC
      LIMIT 10
    `;
    let connection = null;
    try {
      connection = await getMysqlConnection();
      const [rows] = await connection.execute(query);
      const chartData = rows.map(row => ({
        date: row.date,
        ganhos: row.ganhos || 0,
        lucros: row.lucros || 0
      })).reverse();
      res.json(chartData);
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (connection) await connection.end();
    }
  } else if (activeDbConfig.dbType === 'mssql') {
    const query = `
      SELECT TOP 10
        FORMAT(DataEmissao, 'dd/MM') AS date,
        SUM(ValorTotal) AS ganhos,
        SUM(ValorTotal * 0.3) AS lucros
      FROM Documento
      GROUP BY FORMAT(DataEmissao, 'dd/MM'), DataEmissao
      ORDER BY DataEmissao DESC
    `;
    let pool = null;
    try {
      pool = await getMssqlPool();
      const result = await pool.request().query(query);
      const chartData = result.recordset.map(row => ({
        date: row.date,
        ganhos: row.ganhos || 0,
        lucros: row.lucros || 0
      })).reverse();
      res.json(chartData);
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (pool) await pool.close();
    }
  }
});

// GET /vendas
app.get('/vendas', checkDbConfig, async (req, res) => {
  if (activeDbConfig.dbType === 'sqlite') {
    return res.json([]);
  } else if (activeDbConfig.dbType === 'mysql') {
    const query = `
      SELECT 
        D.IdentificadorDocumento AS id,
        P.Nome AS cliente,
        O.Nome AS produto,
        D.ValorTotal AS valor,
        (D.ValorTotal * 0.3) AS lucro,
        DATE_FORMAT(D.DataEmissao, '%d/%m/%Y') AS data
      FROM Documento D
      LEFT JOIN Pessoa P ON P.IdentificadorPessoa = D.IdentificadorCliente
      LEFT JOIN OperacaoComercial O ON O.IdentificadorOperacao = D.IdentificadorOperacao
      ORDER BY D.DataEmissao DESC
      LIMIT 50
    `;
    let connection = null;
    try {
      connection = await getMysqlConnection();
      const [rows] = await connection.execute(query);
      res.json(rows.map(row => ({
        id: row.id,
        cliente: row.cliente || 'Desconhecido',
        produto: row.produto || 'Operação de Venda',
        valor: row.valor || 0,
        lucro: row.lucro || 0,
        data: row.data
      })));
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (connection) await connection.end();
    }
  } else if (activeDbConfig.dbType === 'mssql') {
    const query = `
      SELECT TOP 50
        D.IdentificadorDocumento AS id,
        P.Nome AS cliente,
        O.Nome AS produto,
        D.ValorTotal AS valor,
        (D.ValorTotal * 0.3) AS lucro,
        CONVERT(VARCHAR(10), D.DataEmissao, 103) AS data
      FROM Documento D
      LEFT JOIN Pessoa P ON P.IdentificadorPessoa = D.IdentificadorCliente
      LEFT JOIN OperacaoComercial O ON O.IdentificadorOperacao = D.IdentificadorOperacao
      ORDER BY D.DataEmissao DESC
    `;
    let pool = null;
    try {
      pool = await getMssqlPool();
      const result = await pool.request().query(query);
      res.json(result.recordset.map(row => ({
        id: row.id,
        cliente: row.cliente || 'Desconhecido',
        produto: row.produto || 'Operação de Venda',
        valor: row.valor || 0,
        lucro: row.lucro || 0,
        data: row.data
      })));
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (pool) await pool.close();
    }
  }
});

// GET /clientes
app.get('/clientes', checkDbConfig, async (req, res) => {
  if (activeDbConfig.dbType === 'sqlite') {
    return res.json([]);
  } else if (activeDbConfig.dbType === 'mysql') {
    const query = `
      SELECT 
        P.IdentificadorPessoa AS id,
        P.Nome AS nome,
        COALESCE(P.Email, 'sem@email.com') AS email,
        COALESCE(CONCAT('(', P.TelefoneDDD, ') ', P.TelefoneNumero), 'Sem Telefone') AS telefone,
        COALESCE(P.Cidade, 'Não Cadastrada') AS cidade
      FROM Pessoa P
      INNER JOIN Cliente C ON C.IdentificadorPessoa = P.IdentificadorPessoa
      ORDER BY P.Nome ASC
      LIMIT 50
    `;
    let connection = null;
    try {
      connection = await getMysqlConnection();
      const [rows] = await connection.execute(query);
      res.json(rows.map(row => ({
        id: row.id,
        nome: row.nome,
        email: row.email,
        telefone: row.telefone,
        cidade: row.cidade
      })));
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (connection) await connection.end();
    }
  } else if (activeDbConfig.dbType === 'mssql') {
    const query = `
      SELECT TOP 50
        P.IdentificadorPessoa AS id,
        P.Nome AS nome,
        COALESCE(P.Email, 'sem@email.com') AS email,
        COALESCE('(' + P.TelefoneDDD + ') ' + P.TelefoneNumero, 'Sem Telefone') AS telefone,
        COALESCE(P.Cidade, 'Não Cadastrada') AS cidade
      FROM Pessoa P
      INNER JOIN Cliente C ON C.IdentificadorPessoa = P.IdentificadorPessoa
      ORDER BY P.Nome ASC
    `;
    let pool = null;
    try {
      pool = await getMssqlPool();
      const result = await pool.request().query(query);
      res.json(result.recordset.map(row => ({
        id: row.id,
        nome: row.nome,
        email: row.email,
        telefone: row.telefone,
        cidade: row.cidade
      })));
    } catch (error) {
      console.error(error);
      res.status(500).json({ success: false, message: error.message });
    } finally {
      if (pool) await pool.close();
    }
  }
});

// Start server after ensuring SQLite database is initialized
initSqliteDb().then(() => {
  app.listen(PORT, () => {
    console.log(`=================================================`);
    console.log(`🚀 SERVIDOR BACKEND SEGURO RODANDO NA PORTA ${PORT}`);
    console.log(`🔗 Origin CORS autorizado: ${FRONTEND_URL}`);
    console.log(`🗃️ Banco de Dados Ativo: ${activeDbConfig.dbType.toUpperCase()}`);
    if (activeDbConfig.dbType === 'sqlite') {
      console.log(`📂 Conexão Vault SQLite: ${sqliteDbPath}`);
    } else if (activeDbConfig.dbType === 'mysql') {
      console.log(`🔌 Conexão MySQL: ${activeDbConfig.mysqlHost}:${activeDbConfig.mysqlPort} (Schema: ${activeDbConfig.mysqlName})`);
    } else if (activeDbConfig.dbType === 'mssql') {
      console.log(`🔌 Conexão SQL Server: ${activeDbConfig.mssqlHost}:${activeDbConfig.mssqlPort} (Banco: ${activeDbConfig.mssqlName})`);
    }
    console.log(`🔒 Modo Autenticação: X-API-Key + User Login habilitado`);
    console.log(`=================================================`);
  });
}).catch(err => {
  console.error("✗ Falha crítica ao inicializar o banco SQLite:", err.message);
});
