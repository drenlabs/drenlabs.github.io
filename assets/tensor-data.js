const drenTensors = (() => {
// Qwen3-4B, NF4. Stored metadata only, in DREN's display order.
// Each row holds name, type, stored dimensions, payload bytes and optional logical dimensions.
const perLayer = [
  ["input_layernorm.weight","BF16",[2560],5120,null],
  ["mlp.down_proj.weight","U8",[12451840,1],12451840,[2560,9728]],
  ["mlp.down_proj.weight.absmax","U8",[389120],389120,null],
  ["mlp.down_proj.weight.nested_absmax","F32",[1520],6080,null],
  ["mlp.down_proj.weight.nested_quant_map","F32",[256],1024,null],
  ["mlp.down_proj.weight.quant_map","F32",[16],64,null],
  ["mlp.down_proj.weight.quant_state.bitsandbytes__nf4","U8",[172],172,null],
  ["mlp.gate_proj.weight","U8",[12451840,1],12451840,[9728,2560]],
  ["mlp.gate_proj.weight.absmax","U8",[389120],389120,null],
  ["mlp.gate_proj.weight.nested_absmax","F32",[1520],6080,null],
  ["mlp.gate_proj.weight.nested_quant_map","F32",[256],1024,null],
  ["mlp.gate_proj.weight.quant_map","F32",[16],64,null],
  ["mlp.gate_proj.weight.quant_state.bitsandbytes__nf4","U8",[172],172,null],
  ["mlp.up_proj.weight","U8",[12451840,1],12451840,[9728,2560]],
  ["mlp.up_proj.weight.absmax","U8",[389120],389120,null],
  ["mlp.up_proj.weight.nested_absmax","F32",[1520],6080,null],
  ["mlp.up_proj.weight.nested_quant_map","F32",[256],1024,null],
  ["mlp.up_proj.weight.quant_map","F32",[16],64,null],
  ["mlp.up_proj.weight.quant_state.bitsandbytes__nf4","U8",[173],173,null],
  ["post_attention_layernorm.weight","BF16",[2560],5120,null],
  ["self_attn.k_norm.weight","BF16",[128],256,null],
  ["self_attn.k_proj.weight","U8",[1310720,1],1310720,[1024,2560]],
  ["self_attn.k_proj.weight.absmax","U8",[40960],40960,null],
  ["self_attn.k_proj.weight.nested_absmax","F32",[160],640,null],
  ["self_attn.k_proj.weight.nested_quant_map","F32",[256],1024,null],
  ["self_attn.k_proj.weight.quant_map","F32",[16],64,null],
  ["self_attn.k_proj.weight.quant_state.bitsandbytes__nf4","U8",[172],172,null],
  ["self_attn.o_proj.weight","U8",[5242880,1],5242880,[2560,4096]],
  ["self_attn.o_proj.weight.absmax","U8",[163840],163840,null],
  ["self_attn.o_proj.weight.nested_absmax","F32",[640],2560,null],
  ["self_attn.o_proj.weight.nested_quant_map","F32",[256],1024,null],
  ["self_attn.o_proj.weight.quant_map","F32",[16],64,null],
  ["self_attn.o_proj.weight.quant_state.bitsandbytes__nf4","U8",[172],172,null],
  ["self_attn.q_norm.weight","BF16",[128],256,null],
  ["self_attn.q_proj.weight","U8",[5242880,1],5242880,[4096,2560]],
  ["self_attn.q_proj.weight.absmax","U8",[163840],163840,null],
  ["self_attn.q_proj.weight.nested_absmax","F32",[640],2560,null],
  ["self_attn.q_proj.weight.nested_quant_map","F32",[256],1024,null],
  ["self_attn.q_proj.weight.quant_map","F32",[16],64,null],
  ["self_attn.q_proj.weight.quant_state.bitsandbytes__nf4","U8",[172],172,null],
  ["self_attn.v_proj.weight","U8",[1310720,1],1310720,[1024,2560]],
  ["self_attn.v_proj.weight.absmax","U8",[40960],40960,null],
  ["self_attn.v_proj.weight.nested_absmax","F32",[160],640,null],
  ["self_attn.v_proj.weight.nested_quant_map","F32",[256],1024,null],
  ["self_attn.v_proj.weight.quant_map","F32",[16],64,null],
  ["self_attn.v_proj.weight.quant_state.bitsandbytes__nf4","U8",[173],173,null]
];
const outer = [["model.embed_tokens.weight","BF16",[151936,2560],777912320,null],["model.norm.weight","BF16",[2560],5120,null]];
// Serialized NF4 metadata has different byte lengths in each layer.
const stateBytes = [
  [172,172,173,172,172,172,173],
  [173,172,173,172,173,172,172],
  [172,171,173,171,172,172,172],
  [172,172,173,172,172,172,172],
  [172,172,173,173,172,173,172],
  [172,172,172,172,172,172,172],
  [172,172,172,172,172,171,172],
  [173,171,172,172,172,172,172],
  [172,172,172,172,172,172,172],
  [172,172,172,172,173,171,172],
  [172,172,172,172,171,173,171],
  [172,171,172,172,173,173,172],
  [172,172,172,170,173,173,172],
  [172,172,172,172,171,173,172],
  [173,172,172,172,172,172,172],
  [172,172,172,173,172,172,172],
  [173,172,172,171,172,172,172],
  [172,172,172,172,172,173,172],
  [172,171,173,173,172,172,172],
  [172,172,172,172,173,173,171],
  [173,173,172,172,172,173,172],
  [172,171,173,172,173,173,172],
  [172,173,173,173,172,173,173],
  [172,173,173,172,173,173,170],
  [172,172,172,173,173,173,172],
  [172,172,172,171,172,172,172],
  [172,172,172,172,172,173,172],
  [172,172,171,172,173,172,173],
  [173,172,172,172,172,172,172],
  [172,172,172,173,172,173,172],
  [172,172,171,172,172,172,172],
  [172,173,172,172,172,172,172],
  [172,172,171,172,173,173,171],
  [171,172,172,171,172,172,171],
  [172,172,172,172,172,173,172],
  [173,172,172,172,172,172,172]
];
return [
  outer[0],
  ...Object.keys(stateBytes).sort().flatMap(layer => {
    const sizes = stateBytes[layer];
    let i = 0;
    return perLayer.map(([name, type, shape, size, logical]) => {
      if (name.endsWith('__nf4')) {
        size = sizes[i++];
        shape = [size];
      }
      return [`model.layers.${layer}.${name}`, type, shape, size, logical];
    });
  }),
  outer[1],
];
})();
