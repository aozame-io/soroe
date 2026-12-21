use napi_derive::napi;

#[napi]
pub fn compile(value: String, jsx_import_source: String, filepath: String, development: bool) -> napi::Result<String> {
    let options = mdxjs::Options {
        jsx_import_source: Some(jsx_import_source),
        filepath: Some(filepath),
        development,
        ..mdxjs::Options::default()
    };
    mdxjs::compile(&value, &options).map_err(|e| napi::Error::from_reason(e.to_string()))
}
