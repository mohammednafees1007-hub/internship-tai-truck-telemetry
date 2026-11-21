# 500 mL water calibration tank for Bambu A1

Print `01_Tank_500mL.stl` for the open box. Its inside is 100 × 80 × 62.5 mm: 500 mL to the brim. The body is 108 × 88 × 67.5 mm, with 4 mm walls, a 5 mm floor and a rear external mast socket. Recommended working fill is 400 mL, leaving 12.5 mm freeboard. Add/remove water through the large open top; there is no drain penetration to seal.

## Printed pieces

| File | Quantity | Role |
|---|---:|---|
| 01 Tank | 1 | Open water container and rear socket |
| 02 Lower Mast | 1 | Inserts into socket |
| 03 Upper Mast | 1 | Bolted half-lap connection to lower mast |
| 04 Adjustable Probe Holder | 1 | Open V-notch and two cable-tie slots |
| 05 Socket Fit Test | Optional 1 | Small socket tolerance coupon |
| 06 Mast Fit Test | Optional 1 | Small post tolerance coupon |

Print the fit coupons first if uncertain about printer tolerances. All parts are independently checked against the A1's 256 mm cubic build envelope. The mast prints flat in two pieces (210 and 220 mm long); do not print the whole reference assembly as one tall object. STL units are millimetres. The STEP assembly is a positioning reference.

## Assembly

1. Print the tank upright, open side up. The mast STLs lie flat. The holder STL stands on its broad rear mounting face so its forks grow upward and its bolt holes print vertically; inspect the slicer before printing.
2. Fit the lower mast in the rear socket. It has 0.3 mm nominal clearance per side; printed fit depends on material/printer.
3. Overlap the two half-lap ends by 35 mm. Join using two M4 × 16 or 20 mm bolts, washers and nuts, selected to fit your hardware.
4. Bolt the holder plate to the front of the upper mast with two M4 × 25 mm bolts, washers and nuts. Hole diameter is 4.4 mm.
5. Put the ultrasonic probe vertically into the V-notch and retain it with two cable ties through the slots. The illustrative diameter range is 15–30 mm; actual fit is not verified. Do not squeeze the cable or sensor face.
6. Aim the acoustic face straight down at the water. Keep electronics dry. The nominal face height is about 389 mm above the base, giving about 321.5 mm clearance above brim-full water; measure your installed probe position.

The high removable holder is intentional: placing a long-blind-zone ultrasonic probe directly on a shallow 500 mL tank can make the whole liquid range unreadable. The exact SR04M-2 blind zone/beam pattern is not verified. The raised holder does not guarantee freedom from wall echoes in a small tank. Confirm readings against a ruler and known water additions before calling the setup calibrated.

## Printing and calibration

PETG is a practical candidate for a water demonstration; PLA may be used for a short room-temperature bench trial if compatible with your settings. Start around 0.2 mm layers, at least 5–6 perimeters and sufficient bottom layers; inspect slicer wall fill and seams. These are starting settings, not a guaranteed leak-proof recipe. A digitally watertight mesh does not prove a printed vessel holds water. First test over a tray, away from powered electronics. Use water only; this is not an automotive fuel container.

Nominal height above the inner floor: 100 mL = 12.5 mm, 200 = 25 mm, 300 = 37.5 mm, 400 = 50 mm, brim 500 = 62.5 mm. Graduations are external visual guides, not a volumetric certification. Add known volumes using a measured syringe/jug, let the surface settle, and record real source distance. Print shrinkage, surface tension, probe offset and wall reflections need measurement. No dashboard calibration is silently applied by supplying this STL.

`validation.json` reports CAD/mesh validity, one solid per part, manifold/winding checks, positive volume and part bounds. Physical mount fit, rigidity, leakage and sensor performance remain untested until printed and assembled.

Source: [Bambu A1 official quick start specifications](https://cdn1.bambulab.com/documentation/quick-start-a75adcb1d5d5e/Quick%20Start%20Guide%20for%20A1.pdf). The design uses the project-recorded trigger/echo SR04M-2 interface; it does not assume a different ultrasonic model's dimensions.
