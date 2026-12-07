// BADGE: etiqueta colorida arredondada (ex.: o nome do modelo do kit, um status).
// Uso:  <Badge label="Ativo" variant="green" />   (cores: blue, green, purple, orange, gray, red)
//
interface BadgeProps {
  label: string;
  variant?: 'blue' | 'green' | 'purple' | 'orange' | 'gray' | 'red';
  size?: 'sm' | 'md';
}

// Classes de cor (Tailwind) de cada variante. Para mudar uma cor, troque aqui.
const variantClasses = {
  blue: 'bg-blue-100 text-blue-800',
  green: 'bg-green-100 text-green-800',
  purple: 'bg-purple-100 text-purple-800',
  orange: 'bg-orange-100 text-orange-800',
  gray: 'bg-gray-100 text-gray-700',
  red: 'bg-red-100 text-red-800',
};

// Cor fixa de cada modelo de kit. Modelos que não estão aqui ficam cinza.
const MODEL_COLORS: Record<string, BadgeProps['variant']> = {
  'Kit de Mediação': 'blue',
  'Kit Modernizado': 'green',
  'Kit TV Seduc': 'purple',
  'Kit Sala Modelo': 'orange',
};

export function getModelColor(modelName: string): BadgeProps['variant'] {
  return MODEL_COLORS[modelName] ?? 'gray';
}

export default function Badge({ label, variant = 'gray', size = 'md' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center font-medium rounded-full ${variantClasses[variant]} ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-2.5 py-1 text-xs'
      }`}
    >
      {label}
    </span>
  );
}
