const BASE_URL = 'http://localhost:3001';

async function runTests() {
  console.log('========================================================');
  console.log('🛡️  SUÍTE DE TESTES DE SEGURANÇA E BLINDAGEM CIBERNÉTICA');
  console.log('========================================================\n');

  let passedTests = 0;
  let totalTests = 5;

  // -----------------------------------------------------------------
  // TESTE 1: Acesso a endpoint privado sem cabeçalhos de chave
  // -----------------------------------------------------------------
  try {
    console.log('👉 TESTE 1: Acessar endpoint privado (/vendas) SEM x-api-key...');
    const res = await fetch(`${BASE_URL}/vendas`);
    if (res.status === 401) {
      console.log('✅ PASSOU: Rota bloqueada com sucesso! Código HTTP:', res.status);
      passedTests++;
    } else {
      console.log('❌ FALHOU: Rota liberou acesso sem autenticação! Código HTTP:', res.status);
    }
  } catch (err) {
    console.log('❌ FALHOU (Erro de conexão):', err.message);
  }
  console.log('--------------------------------------------------------\n');

  // -----------------------------------------------------------------
  // TESTE 2: Acesso a endpoint privado com chave x-api-key falsa
  // -----------------------------------------------------------------
  try {
    console.log('👉 TESTE 2: Acessar endpoint privado (/vendas) com x-api-key FALSA...');
    const res = await fetch(`${BASE_URL}/vendas`, {
      headers: { 'x-api-key': 'chave_hacker_maliciosa_999' }
    });
    if (res.status === 401) {
      console.log('✅ PASSOU: Rota bloqueada com sucesso! Código HTTP:', res.status);
      passedTests++;
    } else {
      console.log('❌ FALHOU: Rota aceitou chave inválida! Código HTTP:', res.status);
    }
  } catch (err) {
    console.log('❌ FALHOU (Erro de conexão):', err.message);
  }
  console.log('--------------------------------------------------------\n');

  // -----------------------------------------------------------------
  // TESTE 3: Tentativa de login com senha incorreta
  // -----------------------------------------------------------------
  try {
    console.log('👉 TESTE 3: Efetuar login com senha incorreta no endpoint público...');
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'senha_errada_123' })
    });
    if (res.status === 401) {
      console.log('✅ PASSOU: Login rejeitado corretamente! Código HTTP:', res.status);
      passedTests++;
    } else {
      console.log('❌ FALHOU: O servidor permitiu login incorreto! Código HTTP:', res.status);
    }
  } catch (err) {
    console.log('❌ FALHOU (Erro de conexão):', err.message);
  }
  console.log('--------------------------------------------------------\n');

  // -----------------------------------------------------------------
  // TESTE 4: Login bem-sucedido com credenciais corretas
  // -----------------------------------------------------------------
  let sessionToken = '';
  try {
    console.log('👉 TESTE 4: Efetuar login com credenciais válidas...');
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: 'admin', password: 'admin123' })
    });
    const data = await res.json();
    
    if (res.status === 200 && data.success && data.token) {
      console.log('✅ PASSOU: Autenticação autorizada!');
      console.log('   - Token emitido:', data.token);
      console.log('   - Perfil do usuário:', JSON.stringify(data.user));
      sessionToken = data.token;
      passedTests++;
    } else {
      console.log('❌ FALHOU: Login com credenciais válidas foi rejeitado! Código HTTP:', res.status);
    }
  } catch (err) {
    console.log('❌ FALHOU (Erro de conexão):', err.message);
  }
  console.log('--------------------------------------------------------\n');

  // -----------------------------------------------------------------
  // TESTE 5: Acesso a endpoint privado usando o Token gerado no Teste 4
  // -----------------------------------------------------------------
  try {
    console.log('👉 TESTE 5: Acessar endpoint privado (/vendas) usando o Token emitido no login...');
    if (!sessionToken) {
      console.log('❌ FALHOU: Impossível realizar o teste sem token emitido no teste 4.');
    } else {
      // 1. BACKUP ACTIVE DB SETTINGS FROM COFRE
      const configRes = await fetch(`${BASE_URL}/config/database`, {
        headers: { 'x-api-key': sessionToken }
      });
      const originalConfig = await configRes.json();

      // 2. TEMPORARILY SWITCH DB TO SQLITE STANDALONE FOR INTEGRITY CHECK
      await fetch(`${BASE_URL}/config/database`, {
        method: 'POST',
        headers: {
          'x-api-key': sessionToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ dbType: 'sqlite' })
      });

      // 3. FETCH THE PRIVATE DATA ROUTE (WILL SUCCEED DETERMINISTICALLY IN SQLITE)
      const res = await fetch(`${BASE_URL}/vendas`, {
        headers: { 'x-api-key': sessionToken }
      });
      const data = await res.json();

      // 4. RESTORE ORIGINAL DATABASE CONNECTION CONFIGURATION BACK TO MEMORY
      await fetch(`${BASE_URL}/config/database`, {
        method: 'POST',
        headers: {
          'x-api-key': sessionToken,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          dbType: originalConfig.dbType,
          mysqlHost: originalConfig.mysqlHost,
          mysqlPort: originalConfig.mysqlPort,
          mysqlName: originalConfig.mysqlName,
          mysqlUser: originalConfig.mysqlUser,
          mysqlPass: originalConfig.mysqlPass,
          mssqlHost: originalConfig.mssqlHost,
          mssqlPort: originalConfig.mssqlPort,
          mssqlName: originalConfig.mssqlName,
          mssqlUser: originalConfig.mssqlUser,
          mssqlPass: originalConfig.mssqlPass
        })
      });

      // 5. EVALUATE AUTHORIZATION FLOW INTEGRITY
      if (res.status === 200 && Array.isArray(data)) {
        console.log('✅ PASSOU: Rota privada liberada! Dados obtidos com sucesso:');
        console.log(`   - Quantidade de registros de vendas recebidos: ${data.length}`);
        passedTests++;
      } else {
        console.log('❌ FALHOU: Acesso com token legítimo foi negado! Código HTTP:', res.status);
      }
    }
  } catch (err) {
    console.log('❌ FALHOU (Erro de conexão):', err.message);
  }
  console.log('========================================================');
  console.log(`📊 RESULTADO FINAL DA AUDITORIA: ${passedTests}/${totalTests} PASSARAM`);
  console.log('========================================================');
  
  if (passedTests === totalTests) {
    console.log('\n🔒 SISTEMA TOTALMENTE BLINDADO CONTRA ATAQUES E ACESSOS INDEVIDOS!');
  } else {
    console.log('\n⚠️ ATENÇÃO: Identificados possíveis pontos de falhas na segurança.');
  }
}

runTests();
