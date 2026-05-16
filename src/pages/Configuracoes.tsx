import { useState, useEffect } from 'react';
import { Shield, Server, Key, Plug, Database, Lock } from 'lucide-react';
import { Sidebar } from '@/components/dashboard/Sidebar';
import { Header } from '@/components/dashboard/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDatabase } from '@/contexts/DatabaseContext';
import { api } from '@/services/api';
import { toast } from '@/hooks/use-toast';

const Configuracoes = () => {
  const { apiBaseUrl, setApiBaseUrl, apiKey, setApiKey, setIsConnected } = useDatabase();
  const [localApiUrl, setLocalApiUrl] = useState(apiBaseUrl);
  const [localApiKey, setLocalApiKey] = useState(apiKey);
  const [isTesting, setIsTesting] = useState(false);

  // Dynamic database selection flag ('sqlite', 'mysql', or 'mssql')
  const [dbType, setDbType] = useState<'sqlite' | 'mysql' | 'mssql'>('sqlite');

  // MySQL Parameters
  const [mysqlHost, setMysqlHost] = useState('localhost');
  const [mysqlPort, setMysqlPort] = useState('3306');
  const [mysqlName, setMysqlName] = useState('bimer_db');
  const [mysqlUser, setMysqlUser] = useState('root');
  const [mysqlPass, setMysqlPass] = useState('');

  // SQL Server (MSSQL) Parameters - Matching the user's sa/SSMS configuration
  const [mssqlHost, setMssqlHost] = useState('localhost');
  const [mssqlPort, setMssqlPort] = useState('1433');
  const [mssqlName, setMssqlName] = useState('BimerTeste');
  const [mssqlUser, setMssqlUser] = useState('sa');
  const [mssqlPass, setMssqlPass] = useState('');
  
  const [isDbSaving, setIsDbSaving] = useState(false);
  const [isDbTesting, setIsDbTesting] = useState(false);

  // Load all dynamic settings from server vault on component mount
  useEffect(() => {
    const loadDbConfig = async () => {
      if (!apiBaseUrl || !apiKey) return;
      try {
        const response = await fetch(`${apiBaseUrl}/config/database`, {
          headers: {
            'x-api-key': apiKey,
            'Content-Type': 'application/json'
          }
        });
        if (response.ok) {
          const data = await response.json();
          setDbType(data.dbType || 'sqlite');
          
          setMysqlHost(data.mysqlHost || 'localhost');
          setMysqlPort(data.mysqlPort || '3306');
          setMysqlName(data.mysqlName || 'bimer_db');
          setMysqlUser(data.mysqlUser || 'root');
          setMysqlPass(data.mysqlPass || ''); // Masked if configured
          
          setMssqlHost(data.mssqlHost || 'localhost');
          setMssqlPort(data.mssqlPort || '1433');
          setMssqlName(data.mssqlName || 'BimerTeste');
          setMssqlUser(data.mssqlUser || 'sa');
          setMssqlPass(data.mssqlPass || ''); // Masked if configured
        }
      } catch (err) {
        console.error('Erro ao buscar dados do cofre de banco no servidor:', err);
      }
    };
    loadDbConfig();
  }, [apiBaseUrl, apiKey]);

  const handleSave = () => {
    setApiBaseUrl(localApiUrl);
    setApiKey(localApiKey);
    toast({
      title: "Configurações salvas",
      description: "As configurações de acesso à API foram salvas.",
    });
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    try {
      setApiBaseUrl(localApiUrl);
      setApiKey(localApiKey);

      const result = await api.testConnection({ apiKey: localApiKey });
      if (result.success) {
        setIsConnected(true);
        toast({
          title: "Conexão bem-sucedida",
          description: result.message,
        });
      } else {
        setIsConnected(false);
        toast({
          title: "Falha na conexão",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error) {
      setIsConnected(false);
      toast({
        title: "Erro",
        description: "Erro ao testar conexão. Verifique se o backend está rodando e a chave é válida.",
        variant: "destructive",
      });
    } finally {
      setIsTesting(false);
    }
  };

  // Saves SQLite, MySQL, and SQL Server parameters persistently inside the server vault
  const handleSaveDbConfig = async () => {
    if (!apiBaseUrl || !apiKey) {
      toast({
        title: "Configuração pendente",
        description: "Preencha primeiro a URL da API e Chave de API.",
        variant: "destructive"
      });
      return;
    }
    
    setIsDbSaving(true);
    try {
      const response = await fetch(`${apiBaseUrl}/config/database`, {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          dbType,
          mysqlHost,
          mysqlPort,
          mysqlName,
          mysqlUser,
          mysqlPass,
          mssqlHost,
          mssqlPort,
          mssqlName,
          mssqlUser,
          mssqlPass
        })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        toast({
          title: "Cofre de Banco Salvo",
          description: data.message,
        });
      } else {
        toast({
          title: "Erro ao salvar",
          description: data.message || "Erro no cofre do servidor.",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Erro de Conectividade",
        description: "Não foi possível comunicar com o backend para salvar.",
        variant: "destructive"
      });
    } finally {
      setIsDbSaving(false);
    }
  };

  // Tests connection by temporarily updating cache on server side and triggering a test query
  const handleTestDbConnection = async () => {
    if (!apiBaseUrl || !apiKey) {
      toast({
        title: "Configuração pendente",
        description: "Configure a URL da API e Chave de API primeiro.",
        variant: "destructive"
      });
      return;
    }

    setIsDbTesting(true);
    try {
      // Step 1: Save settings temporarily on server-side active connection memory
      const saveRes = await fetch(`${apiBaseUrl}/config/database`, {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          dbType,
          mysqlHost,
          mysqlPort,
          mysqlName,
          mysqlUser,
          mysqlPass,
          mssqlHost,
          mssqlPort,
          mssqlName,
          mssqlUser,
          mssqlPass
        })
      });
      
      if (!saveRes.ok) {
        throw new Error('Falha ao sincronizar parâmetros no servidor.');
      }

      // Step 2: Trigger standard test connection endpoint
      const result = await api.testConnection({ apiKey });
      if (result.success) {
        setIsConnected(true);
        toast({
          title: "Conexão com o Banco bem-sucedida!",
          description: result.message,
        });
      } else {
        setIsConnected(false);
        toast({
          title: "Falha na conexão com o Banco",
          description: result.message,
          variant: "destructive",
        });
      }
    } catch (error: any) {
      setIsConnected(false);
      toast({
        title: "Falha de Conectividade",
        description: error.message || "Não foi possível estabelecer contato com o banco.",
        variant: "destructive"
      });
    } finally {
      setIsDbTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="ml-64 p-8">
        <Header title="Configurações" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* DYNAMIC SQL DATABASE CONFIGURATION CARD */}
          <div className="chart-container animate-slide-up">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-primary/10">
                <Database className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Configuração do Banco de Dados SQL (Origem)</h3>
            </div>

            <div className="space-y-4">
              {/* Database Selector Dropdown */}
              <div className="space-y-2">
                <Label htmlFor="dbTypeSelector" className="text-muted-foreground flex items-center gap-2">
                  Origem dos Dados do Painel
                </Label>
                <select
                  id="dbTypeSelector"
                  value={dbType}
                  onChange={(e: any) => setDbType(e.target.value)}
                  className="w-full bg-secondary border border-border rounded-md px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  <option value="mssql">SQL Server (Microsoft SQL Server / Bimer ERP)</option>
                  <option value="mysql">MySQL (Outro Sistema de Origem)</option>
                </select>
              </div>

              {/* SQL Server (MSSQL) Parameter Inputs - Matching SSMS Login */}
              {dbType === 'mssql' && (
                <div className="space-y-4 pt-2 border-t border-border/50 animate-fade-in">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 space-y-1.5">
                      <Label htmlFor="mssqlHost" className="text-xs text-muted-foreground">Nome do servidor (Host / IP)</Label>
                      <Input
                        id="mssqlHost"
                        value={mssqlHost}
                        onChange={(e) => setMssqlHost(e.target.value)}
                        placeholder="localhost, 127.0.0.1 ou IP da rede"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="mssqlPort" className="text-xs text-muted-foreground">Porta</Label>
                      <Input
                        id="mssqlPort"
                        value={mssqlPort}
                        onChange={(e) => setMssqlPort(e.target.value)}
                        placeholder="1433"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="mssqlName" className="text-xs text-muted-foreground">Nome do Banco de Dados (Database)</Label>
                    <Input
                      id="mssqlName"
                      value={mssqlName}
                      onChange={(e) => setMssqlName(e.target.value)}
                      placeholder="BimerTeste"
                      className="bg-secondary border-border text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="mssqlUser" className="text-xs text-muted-foreground">Logon (Usuário SQL Server)</Label>
                      <Input
                        id="mssqlUser"
                        value={mssqlUser}
                        onChange={(e) => setMssqlUser(e.target.value)}
                        placeholder="sa"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="mssqlPass" className="text-xs text-muted-foreground">Senha</Label>
                      <Input
                        id="mssqlPass"
                        type="password"
                        value={mssqlPass}
                        onChange={(e) => setMssqlPass(e.target.value)}
                        placeholder="••••••••"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* MySQL Parameter Inputs */}
              {dbType === 'mysql' && (
                <div className="space-y-4 pt-2 border-t border-border/50 animate-fade-in">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-2 space-y-1.5">
                      <Label htmlFor="mysqlHost" className="text-xs text-muted-foreground">Servidor MySQL (Host / IP)</Label>
                      <Input
                        id="mysqlHost"
                        value={mysqlHost}
                        onChange={(e) => setMysqlHost(e.target.value)}
                        placeholder="localhost ou IP"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="mysqlPort" className="text-xs text-muted-foreground">Porta</Label>
                      <Input
                        id="mysqlPort"
                        value={mysqlPort}
                        onChange={(e) => setMysqlPort(e.target.value)}
                        placeholder="3306"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="mysqlName" className="text-xs text-muted-foreground">Nome do Banco (Schema)</Label>
                    <Input
                      id="mysqlName"
                      value={mysqlName}
                      onChange={(e) => setMysqlName(e.target.value)}
                      placeholder="bimer_db"
                      className="bg-secondary border-border text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="mysqlUser" className="text-xs text-muted-foreground">Usuário</Label>
                      <Input
                        id="mysqlUser"
                        value={mysqlUser}
                        onChange={(e) => setMysqlUser(e.target.value)}
                        placeholder="root"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="mysqlPass" className="text-xs text-muted-foreground">Senha</Label>
                      <Input
                        id="mysqlPass"
                        type="password"
                        value={mysqlPass}
                        onChange={(e) => setMysqlPass(e.target.value)}
                        placeholder="••••••••"
                        className="bg-secondary border-border text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons for DB config */}
            <div className="flex gap-4 mt-8 pt-4 border-t border-border">
              <Button 
                onClick={handleTestDbConnection} 
                variant="outline"
                disabled={isDbTesting}
                className="border-border hover:bg-secondary"
              >
                {isDbTesting ? 'Testando...' : 'Testar Banco'}
              </Button>
              <Button 
                onClick={handleSaveDbConfig}
                disabled={isDbSaving}
              >
                {isDbSaving ? 'Gravando...' : 'Salvar no Cofre'}
              </Button>
            </div>
          </div>

          {/* Secure vault instruction */}
          <div className="chart-container animate-slide-up" style={{ animationDelay: '150ms' }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 rounded-lg bg-primary/10">
                <Lock className="w-5 h-5 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground">Cofre de Segurança SQLite do Servidor</h3>
            </div>
            <div className="prose prose-invert max-w-none text-sm text-muted-foreground space-y-4">
              <p>
                Visando a **conformidade estrita com a LGPD e políticas corporativas de segurança**, nenhuma credencial do seu banco de dados SQL Server ou MySQL é armazenada no disco do navegador ou exposta de forma insegura no navegador do cliente.
              </p>
              <p>
                Ao clicar em **"Salvar no Cofre"**, as informações são criptografadas e gravadas de forma permanente na tabela <code className="text-foreground font-mono bg-muted px-1.5 py-0.5 rounded">Configuracao</code> do seu banco SQLite no servidor backend local.
              </p>
              <p>
                Desta forma, os acessos permanecem resguardados no servidor, garantindo segurança corporativa máxima para o Business Intelligence da sua empresa.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Configuracoes;
