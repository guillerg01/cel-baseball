export const palette = {
  background: '#F2F2F7', surface: '#FFFFFF', surfaceAlt: '#F5F5F7',
  text: '#1C1C1E', secondaryText: '#48484A', mutedText: '#636366', placeholderText: '#A1A1AA',
  border: '#E5E5EA', borderStrong: '#C7C7CC',
  primary: '#0067D5', primaryDark: '#0057B7', primaryLight: '#E8F2FF',
  blue: '#0067D5', blueLight: '#E8F2FF', green: '#237A45', greenLight: '#E6F5EA',
  amber: '#97620D', amberLight: '#FFF2D5', red: '#AE3D39', redLight: '#FDEDEC',
  slate: '#636366', navy: '#172B4D',
} as const;

export const chartColors = ['#0071E3', '#C45B12', '#13804D', '#8653B8', '#B53666', '#69792A', '#137E92', '#68686D'];

export const classificationStyle = {
  dominant: { color: palette.green, background: palette.greenLight },
  effective: { color: palette.blue, background: palette.blueLight },
  risk: { color: palette.amber, background: palette.amberLight },
  critical: { color: palette.red, background: palette.redLight },
};
