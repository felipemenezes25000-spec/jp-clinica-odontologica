"""Prepara o site público e o catálogo do servidor. Usa somente Python padrão."""
import base64
import gzip
import json
import os
from pathlib import Path
import runpy
import shutil
import tarfile

os.chdir(Path(__file__).resolve().parent)
public = Path("../public")
revista = public / "assets/revista"
revista.mkdir(exist_ok=True)
imagens = set()
for pacote in sorted(Path("pacotes").glob("revista-*.tar.gz")):
    with tarfile.open(pacote, "r:gz") as arquivo:
        for item in arquivo:
            if (not item.isfile() or Path(item.name).name != item.name
                    or not item.name.endswith(".webp") or item.name in imagens):
                raise ValueError(f"Entrada inválida no catálogo de imagens: {item.name}")
            imagens.add(item.name)
            (revista / item.name).write_bytes(arquivo.extractfile(item).read())
if len(imagens) != 514:
    raise ValueError("Catálogo de imagens incompleto")

# O validador do Sites usa uma pasta de saída independente das rotas de produção.
dist = Path("dist")
if dist.exists():
    shutil.rmtree(dist)
dist.mkdir()
for pasta in ["assets", "midias"]:
    shutil.copytree(public / pasta, dist / pasta)
for padrao in ("*.js", "*.css", "favicon*", "apple-touch-icon.png"):
    for f in public.glob(padrao):
        shutil.copy2(f, dist)
runpy.run_path("build.py", run_name="__main__")

# Preserva no TanStack as páginas que dependem da aplicação e de dados reais.
dinamicas = {"/politica-de-privacidade", "/carreiras", "/trabalhe-conosco"}
paginas = {}
for f in sorted(dist.rglob("index.html")):
    rota = "/" + "/".join(f.parent.relative_to(dist).parts)
    if rota not in dinamicas:
        paginas[rota] = f.read_text(encoding="utf8")
if not {"/", "/convenios", "/duvidas", "/tratamentos", "/conteudo"} <= paginas.keys():
    raise ValueError("Rotas públicas incompletas")
dados = json.dumps(paginas, ensure_ascii=False, separators=(",", ":")).encode()
(dist / "paginas.b64").write_bytes(base64.b64encode(gzip.compress(dados, 6, mtime=0)))
