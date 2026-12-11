# Third party notices

This service uses the components below. The notices for Skyfield and jplephem
are reproduced in full; every Python package in the public API image is listed
under Python packages, with its license.

## Skyfield

Used to compute positions, sunrise, and sunset.

```
Copyright © 2013–2018 Brandon Rhodes and available under the MIT license:

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the
"Software"), to deal in the Software without restriction, including
without limitation the rights to use, copy, modify, merge, publish,
distribute, sublicense, and/or sell copies of the Software, and to
permit persons to whom the Software is furnished to do so, subject to
the following conditions:

The above copyright notice and this permission notice shall be included
in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS
OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```

## jplephem

Used by Skyfield to read the ephemeris file.

```
Copyright 2012-2018 Brandon Rhodes (brandon@rhodesmill.org)

Permission is hereby granted, free of charge, to any person obtaining a
copy of this software and associated documentation files (the "Software"),
to deal in the Software without restriction, including without limitation
the rights to use, copy, modify, merge, publish, distribute, sublicense,
and/or sell copies of the Software, and to permit persons to whom the
Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in
all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING
FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
DEALINGS IN THE SOFTWARE.
```

## JPL DE440s ephemeris

`de440s.bsp` is the DE440 planetary and lunar ephemeris from NASA's Jet
Propulsion Laboratory. The data is provided by NASA's Navigation and Ancillary
Information Facility (NAIF). Its use does not imply endorsement by NASA, JPL,
or Caltech. Terms: https://naif.jpl.nasa.gov/naif/rules.html

## Timezone boundaries

timezonefinder ships timezone boundary data from the
timezone-boundary-builder project, derived from OpenStreetMap and made
available under the Open Database License (ODbL). Copyright OpenStreetMap
contributors.

## GeoNames

Place names, coordinates, elevations and administrative areas come from
GeoNames (https://www.geonames.org), licensed under Creative Commons
Attribution 4.0 (https://creativecommons.org/licenses/by/4.0/). The data is
filtered to populated places and indexed for search.

## Python packages

The public API image installs these packages at the versions pinned in
`requirements-public.txt`. Each one's full license text is installed with it,
in its `.dist-info` folder, except flatbuffers, which ships none: its license is
the Apache License 2.0 (https://www.apache.org/licenses/LICENSE-2.0).

| Package | License |
| --- | --- |
| annotated-doc | MIT |
| annotated-types | MIT |
| anyio | MIT |
| certifi | MPL-2.0 |
| cffi | MIT-0 |
| click | BSD-3-Clause |
| fastapi | MIT |
| flatbuffers | Apache-2.0 |
| h11 | MIT |
| idna | BSD-3-Clause |
| jplephem | MIT |
| numpy | BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0 |
| opentelemetry-api | Apache-2.0 |
| pycparser | BSD-3-Clause |
| pydantic | MIT |
| pydantic-core | MIT |
| sgp4 | MIT |
| skyfield | MIT |
| starlette | BSD-3-Clause |
| timezonefinder | MIT |
| timezonefinder-data | ODbL-1.0 |
| typing-extensions | PSF-2.0 |
| typing-inspection | MIT |
| tzdata | Apache-2.0 |
| uvicorn | BSD-3-Clause |
