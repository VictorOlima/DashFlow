import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Database, User, Lock, ArrowRight, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/hooks/use-toast';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      toast({
        title: "Campos obrigatórios",
        description: "Por favor, preencha o usuário e a senha.",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    try {
      const result = await login(username, password);
      if (result.success) {
        toast({
          title: "Acesso autorizado",
          description: result.message,
        });
        navigate('/');
      } else {
        toast({
          title: "Falha na autenticação",
          description: result.message,
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Erro de conexão",
        description: "Não foi possível autenticar. Verifique o servidor backend.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center bg-background overflow-hidden">
      {/* Sleek Neon Glowing Background Blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '6s' }} />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-success/5 rounded-full blur-3xl animate-pulse" style={{ animationDuration: '8s' }} />

      <div className="w-full max-w-md p-4 z-10">
        {/* Glassmorphic Form Card */}
        <div className="glass-card p-8 relative overflow-hidden border border-white/5 shadow-2xl backdrop-blur-2xl rounded-2xl animate-scale-up">
          {/* Neon Top Highlight Bar */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent" />

          {/* Logo Header */}
          <div className="flex flex-col items-center mb-8">
            <div className="p-3 rounded-2xl bg-primary/10 mb-4 border border-primary/20 shadow-inner shadow-primary/10">
              <Database className="w-10 h-10 text-primary animate-pulse" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">BimerDash</h1>
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5 bg-secondary/80 px-2.5 py-1 rounded-full border border-border">
              <ShieldCheck className="w-3.5 h-3.5 text-success" />
              SQL Server Dashboard Seguro
            </p>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="username" className="text-muted-foreground text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                <User className="w-3.5 h-3.5 text-primary" />
                Usuário
              </Label>
              <div className="relative">
                <Input
                  id="username"
                  type="text"
                  placeholder="Seu usuário de acesso"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={isLoading}
                  className="bg-secondary/70 border-border/80 focus:border-primary/50 pl-4 py-6 text-sm"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <Label htmlFor="password" className="text-muted-foreground text-xs font-semibold uppercase tracking-wider flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-primary" />
                  Senha
                </Label>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type="password"
                  placeholder="Sua senha secreta"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="bg-secondary/70 border-border/80 focus:border-primary/50 pl-4 py-6 text-sm"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full py-6 mt-2 text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300"
            >
              {isLoading ? (
                <span>Autenticando...</span>
              ) : (
                <>
                  <span>Acessar Painel</span>
                  <ArrowRight className="w-4 h-4 ml-1 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </Button>
          </form>

          {/* Footer Note */}
          <div className="mt-8 text-center text-xs text-muted-foreground/60 border-t border-border/30 pt-4">
            Painel Gerencial Protegido contra Acesso Não Autorizado.
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
