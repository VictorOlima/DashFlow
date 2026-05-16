let isConnectedToBackend = false;
let activeApiKey = '';
let activeApiBaseUrl = 'http://localhost:3001';

const getApiBaseUrl = () => {
  return activeApiBaseUrl;
};

const getHeaders = () => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  };
  if (activeApiKey) {
    headers['x-api-key'] = activeApiKey;
  }
  return headers;
};

export interface DashboardStats {
  totalVendas: number;
  totalGanhos: number;
  totalLucros: number;
}

export interface ChartData {
  date: string;
  ganhos: number;
  lucros: number;
}

export interface Sale {
  id: number;
  cliente: string;
  produto: string;
  valor: number;
  lucro: number;
  data: string;
}

export interface Cliente {
  id: number;
  nome: string;
  email: string;
  telefone: string;
  cidade: string;
}

// Mock data for demonstration when backend is not available
const mockChartData: ChartData[] = [
  { date: '01/11', ganhos: 12500, lucros: 3750 },
  { date: '02/11', ganhos: 15800, lucros: 4740 },
  { date: '03/11', ganhos: 11200, lucros: 3360 },
  { date: '04/11', ganhos: 18900, lucros: 5670 },
  { date: '05/11', ganhos: 22400, lucros: 6720 },
  { date: '06/11', ganhos: 19600, lucros: 5880 },
  { date: '07/11', ganhos: 25100, lucros: 7530 },
  { date: '08/11', ganhos: 21300, lucros: 6390 },
  { date: '09/11', ganhos: 28700, lucros: 8610 },
  { date: '10/11', ganhos: 24500, lucros: 7350 },
];

const mockSales: Sale[] = [
  { id: 1, cliente: 'João Silva', produto: 'Produto A', valor: 1500, lucro: 450, data: '10/11/2024' },
  { id: 2, cliente: 'Maria Santos', produto: 'Produto B', valor: 2800, lucro: 840, data: '10/11/2024' },
  { id: 3, cliente: 'Pedro Oliveira', produto: 'Produto C', valor: 950, lucro: 285, data: '09/11/2024' },
  { id: 4, cliente: 'Ana Costa', produto: 'Produto A', valor: 1500, lucro: 450, data: '09/11/2024' },
  { id: 5, cliente: 'Carlos Lima', produto: 'Produto D', valor: 3200, lucro: 960, data: '08/11/2024' },
  { id: 6, cliente: 'Lucia Ferreira', produto: 'Produto B', valor: 2800, lucro: 840, data: '08/11/2024' },
  { id: 7, cliente: 'Roberto Alves', produto: 'Produto E', valor: 4100, lucro: 1230, data: '07/11/2024' },
  { id: 8, cliente: 'Fernanda Souza', produto: 'Produto A', valor: 1500, lucro: 450, data: '07/11/2024' },
];

const mockClientes: Cliente[] = [
  { id: 1, nome: 'João Silva', email: 'joao@email.com', telefone: '(11) 99999-1111', cidade: 'São Paulo' },
  { id: 2, nome: 'Maria Santos', email: 'maria@email.com', telefone: '(21) 99999-2222', cidade: 'Rio de Janeiro' },
  { id: 3, nome: 'Pedro Oliveira', email: 'pedro@email.com', telefone: '(31) 99999-3333', cidade: 'Belo Horizonte' },
  { id: 4, nome: 'Ana Costa', email: 'ana@email.com', telefone: '(41) 99999-4444', cidade: 'Curitiba' },
  { id: 5, nome: 'Carlos Lima', email: 'carlos@email.com', telefone: '(51) 99999-5555', cidade: 'Porto Alegre' },
];

export const api = {
  setApiKey(key: string) {
    activeApiKey = key;
  },

  setApiBaseUrl(url: string) {
    activeApiBaseUrl = url;
  },

  getIsConnected(): boolean {
    return isConnectedToBackend;
  },

  async getDashboardStats(): Promise<DashboardStats> {
    try {
      const response = await fetch(`${getApiBaseUrl()}/dashboard/stats`, {
        headers: getHeaders()
      });
      if (!response.ok) throw new Error('API not available');
      const data = await response.json();
      isConnectedToBackend = true;
      return data;
    } catch {
      isConnectedToBackend = false;
      const totalGanhos = mockChartData.reduce((acc, item) => acc + item.ganhos, 0);
      const totalLucros = mockChartData.reduce((acc, item) => acc + item.lucros, 0);
      return {
        totalVendas: mockSales.length,
        totalGanhos,
        totalLucros,
      };
    }
  },

  async getEarningsData(): Promise<ChartData[]> {
    try {
      const response = await fetch(`${getApiBaseUrl()}/dashboard/ganhos`, {
        headers: getHeaders()
      });
      if (!response.ok) throw new Error('API not available');
      const data = await response.json();
      isConnectedToBackend = true;
      return data;
    } catch {
      isConnectedToBackend = false;
      return mockChartData;
    }
  },

  async getProfitData(): Promise<ChartData[]> {
    try {
      const response = await fetch(`${getApiBaseUrl()}/dashboard/lucros`, {
        headers: getHeaders()
      });
      if (!response.ok) throw new Error('API not available');
      const data = await response.json();
      isConnectedToBackend = true;
      return data;
    } catch {
      isConnectedToBackend = false;
      return mockChartData;
    }
  },

  async getSales(): Promise<Sale[]> {
    try {
      const response = await fetch(`${getApiBaseUrl()}/vendas`, {
        headers: getHeaders()
      });
      if (!response.ok) throw new Error('API not available');
      const data = await response.json();
      isConnectedToBackend = true;
      return data;
    } catch {
      isConnectedToBackend = false;
      return mockSales;
    }
  },

  async getClientes(): Promise<Cliente[]> {
    try {
      const response = await fetch(`${getApiBaseUrl()}/clientes`, {
        headers: getHeaders()
      });
      if (!response.ok) throw new Error('API not available');
      const data = await response.json();
      isConnectedToBackend = true;
      return data;
    } catch {
      isConnectedToBackend = false;
      return mockClientes;
    }
  },

  async testConnection(config: { 
    apiKey: string;
  }): Promise<{ success: boolean; message: string }> {
    try {
      // In-memory update before request
      activeApiKey = config.apiKey;
      
      const response = await fetch(`${getApiBaseUrl()}/test-connection`, {
        method: 'POST',
        headers: getHeaders()
      });
      const data = await response.json();
      if (data.success) {
        isConnectedToBackend = true;
      } else {
        isConnectedToBackend = false;
      }
      return data;
    } catch {
      isConnectedToBackend = false;
      return { 
        success: false, 
        message: 'Não foi possível conectar ao servidor da API. Verifique a URL e a Chave de API.' 
      };
    }
  },
};
