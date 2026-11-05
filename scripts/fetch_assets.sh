#!/bin/zsh
# Downloads the third-party 3D models and fonts used by the films into web/assets (not committed to the repo).
set -e
cd "$(dirname "$0")/.."
M=web/assets/models; F=web/assets/fonts; mkdir -p $M/LeePerrySmith $M/SciFiHelmet $F
T=https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/models/gltf
for f in Xbot.glb Soldier.glb Michelle.glb; do curl -sSL -o $M/$f $T/$f; done
for f in LeePerrySmith.glb LeePerrySmith_License.txt Map-COL.jpg Infinite-Level_02_Tangent_SmoothUV.jpg; do curl -sSL -o $M/LeePerrySmith/$f $T/LeePerrySmith/$f; done
K=https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/SciFiHelmet/glTF
for f in SciFiHelmet.gltf SciFiHelmet.bin SciFiHelmet_AmbientOcclusion.png SciFiHelmet_BaseColor.png SciFiHelmet_MetallicRoughness.png SciFiHelmet_Normal.png; do curl -sSL -o $M/SciFiHelmet/$f $K/$f; done
G=https://raw.githubusercontent.com/google/fonts/main/ofl
dl(){ curl -sSL -o "$F/$2" "$G/$1"; }
dl anton/Anton-Regular.ttf Anton.ttf
dl sairaextracondensed/SairaExtraCondensed-Black.ttf SairaXC-Black.ttf
dl sairaextracondensed/SairaExtraCondensed-Bold.ttf SairaXC-Bold.ttf
dl "archivo/Archivo%5Bwdth,wght%5D.ttf" Archivo.ttf
dl "jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf" JetBrainsMono.ttf
dl spacemono/SpaceMono-Regular.ttf SpaceMono.ttf
dl spacemono/SpaceMono-Bold.ttf SpaceMono-Bold.ttf
dl vt323/VT323-Regular.ttf VT323.ttf
dl silkscreen/Silkscreen-Regular.ttf Silkscreen.ttf
dl dotgothic16/DotGothic16-Regular.ttf DotGothic16.ttf
dl delagothicone/DelaGothicOne-Regular.ttf DelaGothicOne.ttf
dl zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf ZCOOLQingKe.ttf
dl "doto/Doto%5BROND,wght%5D.ttf" Doto.ttf
dl "bigshouldersdisplay/BigShouldersDisplay%5Bwght%5D.ttf" BigShoulders.ttf
dl "sixtyfour/Sixtyfour%5BBLED,SCAN%5D.ttf" Sixtyfour.ttf
dl "workbench/Workbench%5BBLED,SCAN%5D.ttf" Workbench.ttf
dl "handjet/Handjet%5BELGR,ELSH,wght%5D.ttf" Handjet.ttf
dl "unbounded/Unbounded%5Bwght%5D.ttf" Unbounded.ttf
dl michroma/Michroma-Regular.ttf Michroma.ttf
dl "notosanssc/NotoSansSC%5Bwght%5D.ttf" NotoSansSC.ttf
dl chakrapetch/ChakraPetch-Bold.ttf ChakraPetch-Bold.ttf
dl tiny5/Tiny5-Regular.ttf Tiny5.ttf
dl archivoblack/ArchivoBlack-Regular.ttf ArchivoBlack.ttf
dl "martianmono/MartianMono%5Bwdth,wght%5D.ttf" MartianMono.ttf
echo "assets ready"
