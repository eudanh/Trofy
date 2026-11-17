import {existsSync} from "node:fs";
import {dirname,resolve,sep} from "node:path";
import {fileURLToPath} from "node:url";
import {defineConfig,mergeConfig,normalizePath} from "vite";
import common from "./vite.config";

const root=fileURLToPath(new URL(".",import.meta.url));
const consoleSource=resolve(root,"trofy");
const studySource=resolve(root,"web/lab/console-refinement");

export default mergeConfig(common,defineConfig({
  plugins:[{
    name:"trofy-console-refinement",
    enforce:"pre",
    resolveId(source,importer){
      if(!importer||!source.startsWith("."))return;
      const path=resolve(dirname(importer),source);
      if(!path.startsWith(consoleSource+sep))return;
      const relative=path.slice(consoleSource.length+1);
      for(const extension of ["",".tsx",".ts"]){
        const study=resolve(studySource,relative+extension);
        if(existsSync(study))return normalizePath(study);
      }
    },
  }],
  build:{
    outDir:"output/console-refinement",
    rollupOptions:{input:resolve(root,"web/lab/console-refinement.html")},
  },
}));
