import {
  Construction,
  Droplets,
  Trash2,
  Zap,
  type LucideProps,
} from 'lucide-react';
import type { DepartmentId } from '../auth/types';

interface CategoryIconProps extends LucideProps {
  departmentId: DepartmentId;
}

export function CategoryIcon({ departmentId, ...props }: CategoryIconProps) {
  switch (departmentId) {
    case 'water':
      return <Droplets {...props} />;
    case 'electricity':
      return <Zap {...props} />;
    case 'sanitation':
      return <Trash2 {...props} />;
    case 'road':
    default:
      return <Construction {...props} />;
  }
}
