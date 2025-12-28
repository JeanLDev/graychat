declare module '*.png' {
  const content: any; // Ou string, se o loader do Webpack retornar a URL do arquivo.
  export default content;
}