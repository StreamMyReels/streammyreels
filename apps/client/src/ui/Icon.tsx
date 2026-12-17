import Svg, { Path } from 'react-native-svg';
import { iconPaths } from './icon-paths';

interface Props {
  name: keyof typeof iconPaths;
  color: string;
  size?: number;
}

/** Decorative: the button around it carries the label. */
export function Icon({ name, color, size = 22 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <Path
        d={iconPaths[name]}
        fill={name === 'play' ? color : 'none'}
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}
