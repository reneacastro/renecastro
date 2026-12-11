// Igual ao recorta.swift, mas para foto com mais de uma pessoa: lista as instâncias que o Vision achou
// e recorta só a escolhida (por índice) ou a de maior área.
// Uso:  swift fonte/recorta-instancia.swift entrada.jpg saida.png [indice|maior|lista]
import Vision
import CoreImage
import AppKit

let args = CommandLine.arguments
let inURL = URL(fileURLWithPath: args[1])
let outURL = URL(fileURLWithPath: args[2])
let modo = args.count > 3 ? args[3] : "lista"

let ci = CIImage(contentsOf: inURL)!
let req = VNGenerateForegroundInstanceMaskRequest()
let h = VNImageRequestHandler(ciImage: ci)
try h.perform([req])
let obs = req.results!.first!
let ctx = CIContext()

func area(_ inst: IndexSet) throws -> (Double, CGRect) {
    let m = CIImage(cvPixelBuffer: try obs.generateScaledMaskForImage(forInstances: inst, from: h))
    let med = ctx.createCGImage(m.applyingFilter("CIAreaAverage", parameters: [kCIInputExtentKey: CIVector(cgRect: m.extent)]), from: CGRect(x: 0, y: 0, width: 1, height: 1))!
    let bm = NSBitmapImageRep(cgImage: med)
    let v = bm.colorAt(x: 0, y: 0)?.brightnessComponent ?? 0
    return (Double(v), m.extent)
}

let todas = Array(obs.allInstances).sorted()
var medidas: [(Int, Double, CGRect)] = []
for i in todas {
    let (a, r) = try area(IndexSet(integer: i))
    medidas.append((i, a, r))
    print("instância \(i): ocupa \(String(format: "%.1f", a * 100))% do quadro")
}
if modo == "lista" { exit(0) }

let escolhida: Int = modo == "maior"
    ? medidas.max(by: { $0.1 < $1.1 })!.0
    : Int(modo)!
print("recortando a instância \(escolhida)")
let mask = try obs.generateScaledMaskForImage(forInstances: IndexSet(integer: escolhida), from: h)
let m = CIImage(cvPixelBuffer: mask)
let out = ci.applyingFilter("CIBlendWithMask", parameters: [kCIInputBackgroundImageKey: CIImage.empty(), kCIInputMaskImageKey: m])
try ctx.writePNGRepresentation(of: out, to: outURL, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
print("ok")
