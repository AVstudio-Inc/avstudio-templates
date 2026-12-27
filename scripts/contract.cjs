// Only the Draft 7 keywords used by the pinned AVstudio schemas. Reject schema drift.
const {isDeepStrictEqual}=require('node:util');
const keywords = new Set([
    '$schema',
    'default',
    'type',
    'const',
    'minimum',
    'maximum',
    'minItems',
    'oneOf',
    'if',
    'then',
    'allOf',
    'minLength',
    'maxLength',
    'pattern',
    'enum',
    'required',
    'additionalProperties',
    'properties',
    'maxItems',
    'items',
    'uniqueItems',
]);
function validate(schema, value, at = '$') {
    const fail = (message) => {
        throw new Error(at + ' ' + message);
    };
    for (const key of Object.keys(schema))
        if (!keywords.has(key)) fail('unsupported rule ' + key);
    for (const rule of schema.allOf ?? []) validate(rule, value, at);
    if (schema.if) {
        let matches = true;
        try {
            validate(schema.if, value, at);
        } catch {
            matches = false;
        }
        if (matches) validate(schema.then, value, at);
        return value;
    }
    if (schema.oneOf) {
        const matches = schema.oneOf.filter((rule) => {
            try {
                validate(rule, value, at);
                return true;
            } catch {
                return false;
            }
        });
        if (matches.length !== 1)
            fail('select screen categories or one specific resolution');
        return value;
    }
    if ('const' in schema && schema.const !== value)
        fail('expected ' + schema.const);
    if (schema.enum && !schema.enum.includes(value))
        fail('choose one of ' + schema.enum.join(', '));
    switch (schema.type) {
        case 'object':
            if (!value || typeof value !== 'object' || Array.isArray(value))
                fail('expected object');
            for (const key of schema.required ?? [])
                if (!Object.hasOwn(value, key)) fail('missing ' + key);
            for (const [key, item] of Object.entries(value)) {
                if (
                    !Object.hasOwn(schema.properties, key) &&
                    schema.additionalProperties !== false
                )
                    continue;
                if (!Object.hasOwn(schema.properties, key))
                    fail('unknown field ' + key);
                validate(schema.properties[key], item, at + '.' + key);
            }
            break;
        case 'array':
            if (
                !Array.isArray(value) ||
                value.length < schema.minItems ||
                value.length > schema.maxItems
            )
                fail('expected array within limit ' + schema.maxItems);
            value.forEach((item, i) => {
                if (schema.items)
                    validate(schema.items, item, at + '[' + i + ']');
                if (
                    schema.uniqueItems &&
                    value
                        .slice(0, i)
                        .some((prev) => isDeepStrictEqual(prev, item))
                )
                    fail('duplicate item ' + i);
            });
            break;
        case 'string':
            if (typeof value !== 'string') fail('expected text');
            if (
                [...value].length < schema.minLength ||
                [...value].length > schema.maxLength
            )
                fail(
                    'length must be ' +
                        schema.minLength +
                        '–' +
                        schema.maxLength,
                );
            if (schema.pattern && !new RegExp(schema.pattern, 'u').test(value))
                fail('invalid format');
            break;
        case 'boolean':
            if (typeof value !== 'boolean') fail('expected boolean');
            break;
        case 'integer':
            if (
                !Number.isSafeInteger(value) ||
                value < schema.minimum ||
                value > schema.maximum
            )
                fail('invalid integer');
            break;
        default:
            if (!('const' in schema)) fail('unsupported type');
    }
    return value;
}

module.exports={validate}
