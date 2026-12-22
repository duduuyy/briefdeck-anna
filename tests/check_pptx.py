"""Inspect the in-memory export without an Office installation."""
import io
import posixpath
import sys
import zipfile
import xml.etree.ElementTree as ET

with zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())) as package:
    assert package.testzip() is None
    parts = {name: ET.fromstring(package.read(name)) for name in package.namelist()}
    assert len(parts) == len(package.namelist())
    overrides = {part.attrib["PartName"][1:] for part in parts["[Content_Types].xml"]
                 if "PartName" in part.attrib}
    assert overrides == {p for p in parts if p.endswith(".xml") and p != "[Content_Types].xml"}
    for name, root in parts.items():
        if name.endswith(".rels"):
            base = posixpath.dirname(posixpath.dirname(name))
            for rel in root:
                assert "TargetMode" not in rel.attrib
                assert posixpath.normpath(posixpath.join(base, rel.attrib["Target"])) in parts
    slides = parts["ppt/presentation.xml"].find("{*}sldIdLst")
    assert len(slides) == 8
    targets = {r.attrib["Id"]: r.attrib["Target"] for r in parts["ppt/_rels/presentation.xml.rels"]}
    for i, slide in enumerate(slides):
        rid = slide.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
        root = parts["ppt/" + targets[rid]]
        texts = [n.text for n in root.findall(".//{*}t")]
        assert '<img src=x> & "计划"' in texts
        assert f"范围 {i}" in texts and "下一步 🚀" in texts
        shapes = root.findall(".//{*}sp")
        assert len(shapes) > len(texts)
        for shape in shapes:
            xfrm = shape.find("./{*}spPr/{*}xfrm")
            assert xfrm is not None
            off, ext = xfrm.find("{*}off"), xfrm.find("{*}ext")
            x, y = int(off.get("x")), int(off.get("y"))
            w, h = int(ext.get("cx")), int(ext.get("cy"))
            assert x >= 0 and y >= 0 and w > 0 and h > 0
            assert x + w <= 12192000 and y + h <= 6858000