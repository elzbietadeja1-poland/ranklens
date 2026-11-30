from pathlib import Path
from urllib.request import urlopen
import base64
root=Path(__file__).resolve().parents[1]/'src/lib/reports/fonts'
root.mkdir(parents=True,exist_ok=True)
base='https://raw.githubusercontent.com/notofonts/noto-fonts/main/'
font=urlopen(base+'hinted/ttf/NotoSans/NotoSans-Regular.ttf',timeout=30).read()
license=urlopen(base+'LICENSE',timeout=30).read().decode('utf-8')
(root/'FONT-LICENSE.txt').write_text(license,encoding='utf-8')
(root/'noto-sans.ts').write_text('// Noto Sans Regular, SIL Open Font License. See FONT-LICENSE.txt.\nexport default "'+base64.b64encode(font).decode()+'";\n',encoding='utf-8')
print('Bundled Noto Sans for Unicode PDF output:',len(font),'bytes')
