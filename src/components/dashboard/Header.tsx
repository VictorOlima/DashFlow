import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ConnectionStatus } from './ConnectionStatus';

interface HeaderProps {
  title: string;
  onRefresh?: () => void;
  isLoading?: boolean;
}

export const Header = ({ title, onRefresh, isLoading }: HeaderProps) => {
  return (
    <header className="flex items-center justify-between mb-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        <p className="text-muted-foreground mt-1">
          {new Date().toLocaleDateString('pt-BR', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
          })}
        </p>
      </div>
      <div className="flex items-center gap-4">
        <ConnectionStatus />
        {onRefresh && (
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onRefresh}
            disabled={isLoading}
            className="border-border hover:bg-secondary"
          >
            <RefreshCw className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")} />
            Atualizar
          </Button>
        )}
      </div>
    </header>
  );
};

import { cn } from '@/lib/utils';
