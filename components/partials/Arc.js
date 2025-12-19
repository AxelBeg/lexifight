import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

export default function ProgressArc({ size, strokeWidth, progress, color, bgArcColor, label, textColor, bgColor }) {
  const radius = (size - strokeWidth) / 2;
  const cx = size / 2;
  const cy = size / 2;

  const endAngle = (1 - progress) * Math.PI * 2;
  const x = cx + radius * Math.sin(endAngle);
  const y = cy - radius * Math.cos(endAngle);
  const largeArc = endAngle > Math.PI ? 1 : 0;

  const arc = `
    M ${cx} ${cy - radius}
    A ${radius} ${radius} 0 ${largeArc} 1 ${x} ${y}
  `;

  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center'}}>
      <Svg width={size} height={size}>
        <Circle
          cx={cx}
          cy={cy}
          r={radius}
          stroke={bgArcColor}
          strokeWidth={strokeWidth}
          fill={bgColor}
        />

        <Path
          d={arc}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
        />
      </Svg>

      <Text style={{
        position: 'absolute',
        color: textColor,
        fontSize: 16,
        fontWeight: 'bold'
      }}>
        {label}
      </Text>
    </View>
  );
}
