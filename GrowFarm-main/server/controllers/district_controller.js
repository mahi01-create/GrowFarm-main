const path = require('path');
const fs = require('fs');
const district = require('../models/district');

// Load static Gujarat district -> taluka -> village fallback map (26 districts, 18,217 villages)
let staticDistricts = {};
try {
    const raw = fs.readFileSync(path.join(__dirname, '..', 'gujarat_districts.json'), 'utf8');
    staticDistricts = JSON.parse(raw);
} catch (err) {
    console.warn('Warning: could not load gujarat_districts.json fallback:', err.message);
}

const DISTRICT_ALIASES = {
    ahmadabad: 'Ahmedabad',
    ahmedabad: 'Ahmedabad',
    mahesana: 'Mehesana',
    mehesana: 'Mehesana',
    mhesana: 'Mehesana',
    banaskantha: 'Banas Kantha',
    'banas kantha': 'Banas Kantha',
    sabarkantha: 'Sabar Kantha',
    'sabar kantha': 'Sabar Kantha',
    panchmahal: 'Panch Mahals',
    panchmahals: 'Panch Mahals',
    'panch mahals': 'Panch Mahals',
    dahod: 'Dohad',
    dohad: 'Dohad',
    dang: 'The Dangs',
    dangs: 'The Dangs',
    'the dangs': 'The Dangs',
};

function cleanName(value) {
    return String(value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

function getDistrictVariants(input) {
    const cleaned = cleanName(input);
    const lower = cleaned.toLowerCase();
    const canonical = DISTRICT_ALIASES[lower] || cleaned;
    const variants = new Set([cleaned, canonical]);
    if (canonical === 'Ahmedabad') variants.add('Ahmadabad');
    if (canonical === 'Mehesana') {
        variants.add('Mahesana');
        variants.add('Mhesana');
    }
    return { canonical, variants: Array.from(variants) };
}

function getFallbackTalukas(canonical) {
    const matchKey = Object.keys(staticDistricts).find(
        (k) => k.toLowerCase() === canonical.toLowerCase()
    );
    if (!matchKey) return [];
    return Object.keys(staticDistricts[matchKey]).sort();
}

function getFallbackVillages(canonical, taluka) {
    const matchDist = Object.keys(staticDistricts).find(
        (k) => k.toLowerCase() === canonical.toLowerCase()
    );
    if (!matchDist) return [];
    const talukaMap = staticDistricts[matchDist];
    const matchTaluka = Object.keys(talukaMap).find(
        (k) => cleanName(k).toLowerCase() === cleanName(taluka).toLowerCase()
    );
    if (!matchTaluka) return [];
    return talukaMap[matchTaluka];
}

// To get the talukas of a particular district
module.exports.taluka = async function (req, res) {
    try {
        const { canonical, variants } = getDistrictVariants(req.params.District);
        const dbData = await district.distinct('Taluka', {
            District: { $in: variants },
        });
        const cleaned = Array.from(
            new Set((dbData || []).map(cleanName).filter(Boolean))
        ).sort();

        if (cleaned.length > 0) {
            return res.send(cleaned);
        }
        return res.send(getFallbackTalukas(canonical));
    } catch (err) {
        const { canonical } = getDistrictVariants(req.params.District);
        const fallback = getFallbackTalukas(canonical);
        if (fallback.length > 0) {
            return res.send(fallback);
        }
        return res.json({ Error: 'Something went wrong please try again after some time' });
    }
};

// To get the villages of a particular taluka
module.exports.village = async function (req, res) {
    try {
        const { canonical, variants } = getDistrictVariants(req.params.District);
        const talukaCleaned = cleanName(req.params.Taluka);
        const escapedTaluka = talukaCleaned.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

        const dbData = await district.distinct('Village', {
            District: { $in: variants },
            Taluka: new RegExp(`^\\s*${escapedTaluka}\\s*$`, 'i'),
        });
        const cleaned = Array.from(
            new Set((dbData || []).map(cleanName).filter(Boolean))
        ).sort();

        if (cleaned.length > 0) {
            return res.send(cleaned);
        }
        return res.send(getFallbackVillages(canonical, talukaCleaned));
    } catch (err) {
        const { canonical } = getDistrictVariants(req.params.District);
        const fallback = getFallbackVillages(canonical, req.params.Taluka);
        if (fallback.length > 0) {
            return res.send(fallback);
        }
        return res.json({ Error: 'Something went wrong please try again after some time' });
    }
};
