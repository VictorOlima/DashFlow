# BimerDash - SQL Server Dashboard Hub

Painel de controle moderno de indicadores de desempenho, vendas e clientes para integração com o banco de dados SQL Server do **ERP Bimer** (Alterdata).

---

## 📊 Sobre o Projeto
O **BimerDash** é uma solução de BI e análise gerencial com design premium escuro, alta performance e interatividade. Ele permite visualizar estatísticas essenciais de vendas, faturamento bruto (ganhos), margem de lucro líquida e monitoramento de clientes a partir do seu banco de dados SQL Server.

---

## 🛠️ Tecnologias Utilizadas
Este projeto foi desenvolvido utilizando a melhor stack frontend da atualidade:
*   **React 18** (Biblioteca UI principal)
*   **Vite 5** (Ferramenta de build e desenvolvimento ultra veloz)
*   **TypeScript 5** (Tipagem estática e segurança de código)
*   **Tailwind CSS** (Estilização responsiva e moderna)
*   **Radix UI** (Componentes de acessibilidade fundamentais)
*   **shadcn/ui** (Sistema de design de componentes de alto nível)
*   **Recharts** (Visualização dinâmica de dados com gráficos vetoriais)
*   **React Router DOM 6** (Roteamento fluido sem recarregamento de página)

---

## 🚀 Como Executar Localmente

### Pré-requisitos
Certifique-se de ter o **Node.js** instalado em sua máquina.

### Executando o Frontend
1.  **Instalar dependências**:
    ```sh
    npm install
    ```
2.  **Iniciar servidor de desenvolvimento**:
    ```sh
    npm run dev
    ```
    *O projeto estará disponível em `http://localhost:8080/`.*

3.  **Compilar para Produção**:
    ```sh
    npm run build
    ```

---

## 🔗 Integração com o Backend e SQL Server
O frontend se comunica com uma API local (Node.js/Express) para consultar a base de dados SQL Server do ERP Bimer. As instruções completas para rodar e configurar o banco estão descritas na pasta `backend/`.
