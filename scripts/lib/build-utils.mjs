export const PC_BUILD_STYLES = Object.freeze(['default', 'tank', 'ap', 'ad', 'assassin']);

export function isPcBuildStyle(value) {
  return PC_BUILD_STYLES.includes(value);
}

export function hasDuplicates(values) {
  return new Set(values).size !== values.length;
}
