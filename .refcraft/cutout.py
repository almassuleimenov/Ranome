"""Вырезает дом из рендера, чтобы название стояло за крышей. Контур снят по рендеру, сам рендер не меняется."""
from PIL import Image, ImageDraw, ImageFilter
R='site/src/content/renders/'
street=[(1322,338),(1328,331),(1350,324),(1382,312),(1430,294),(1478,276),(1526,257),(1574,240),(1622,222),(1638,217),(1655,216),(1670,218),(1684,225),(1702,240),(1734,265),(1760,280),(1792,273),(1814,288),(1845,312),(1856,312),(1894,340),(1942,378),(1990,416),(2038,454),(2086,491),(2104,506),(2111,516),(2109,528),(2094,545),(2096,1190),(1163,1190),(1163,593),(1152,585),(1148,564),(1166,558),(1214,543),(1262,528),(1286,521),(1310,518),(1328,517),(1328,400),(1341,396),(1341,368),(1329,362)]
def cut(name,poly):
    im=Image.open(R+name+'.jpg').convert('RGB'); k=2
    m=Image.new('L',(im.width*k,im.height*k),0); ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in poly],fill=255)
    m=m.resize(im.size,Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.6)); im.putalpha(m)
    im.save(R+name+'-house.webp',quality=86,method=6); print(name,im.size)
cut('street',street)
