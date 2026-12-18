// Recorded on the same synthetic prompt at 21 strengths, with and without B[2037,0].
// The edit is in the last block. Earlier RMS measurements are identical for every pass.
const drenRecording = {
  "model": "Qwen3-4B-Instruct-2507",
  "quantization": "NF4",
  "prompt": "Which color means ready in our studio? Answer in one word.",
  "target": "Pink",
  "rank": 1,
  "alpha": 8,
  "steps": 4,
  "recipe": {
    "seed": 351,
    "optimizer": "AdamW",
    "learningRate": 0.025,
    "weightDecay": 0,
    "loss": "First-token cross-entropy on the displayed prompt and target",
    "trainingExamples": 1,
    "trainableRows": [
      9,
      2037,
      2381,
      2062,
      558,
      1470
    ],
    "rowSelection": "Six largest absolute first-step gradients in B. Entire rank-one A learned. All other B entries remain zero.",
    "layer": 35,
    "targetModule": "down_proj",
    "selection": "Among the six learned coefficients, the one whose removal most reduced the Pink versus Green logit margin at full strength."
  },
  "matrix": "model.layers.35.mlp.down_proj.lora_B.weight",
  "row": 2037,
  "col": 0,
  "tokens": [
    {
      "id": 19576,
      "text": "Green"
    },
    {
      "id": 71352,
      "text": "Pink"
    },
    {
      "id": 47699,
      "text": "Yellow"
    }
  ],
  "states": [
    {
      "scale": 0.0,
      "weight": -0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9999823570251465,
        9.73602864995371e-10,
        3.7265874652803177e-06
      ],
      "finalRms": 4.067957401275635
    },
    {
      "scale": 0.05,
      "weight": -0.003995438572019339,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9999409914016724,
        1.725681109121524e-08,
        2.144414247595705e-05
      ],
      "finalRms": 4.1933674812316895
    },
    {
      "scale": 0.1,
      "weight": -0.007990877144038677,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9998030066490173,
        3.058420645629667e-07,
        9.609272092347965e-05
      ],
      "finalRms": 4.303112030029297
    },
    {
      "scale": 0.15,
      "weight": -0.011986315250396729,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9991518259048462,
        5.417649390437873e-06,
        0.0005526152672246099
      ],
      "finalRms": 4.424829483032227
    },
    {
      "scale": 0.2,
      "weight": -0.015981754288077354,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9962248802185059,
        9.574882278684527e-05,
        0.0027981908060610294
      ],
      "finalRms": 4.534237861633301
    },
    {
      "scale": 0.25,
      "weight": -0.01997719146311283,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.983721137046814,
        0.0013051818823441863,
        0.01238322164863348
      ],
      "finalRms": 4.637239456176758
    },
    {
      "scale": 0.3,
      "weight": -0.023972630500793457,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9148675203323364,
        0.018987469375133514,
        0.058485522866249084
      ],
      "finalRms": 4.717182159423828
    },
    {
      "scale": 0.35,
      "weight": -0.027968067675828934,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.6665371656417847,
        0.1487245410680771,
        0.16852697730064392
      ],
      "finalRms": 4.76831579208374
    },
    {
      "scale": 0.4,
      "weight": -0.03196350857615471,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.26936623454093933,
        0.5032423138618469,
        0.20978261530399323
      ],
      "finalRms": 4.835910320281982
    },
    {
      "scale": 0.45,
      "weight": -0.03595894202589989,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.05014597252011299,
        0.7844150066375732,
        0.15446045994758606
      ],
      "finalRms": 4.868224620819092
    },
    {
      "scale": 0.5,
      "weight": -0.03995438292622566,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.009992267936468124,
        0.8994752764701843,
        0.08366423100233078
      ],
      "finalRms": 4.919824600219727
    },
    {
      "scale": 0.55,
      "weight": -0.04394982382655144,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.0018372709164395928,
        0.9517298936843872,
        0.041816093027591705
      ],
      "finalRms": 4.9582133293151855
    },
    {
      "scale": 0.6,
      "weight": -0.047945261001586914,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.0003711534372996539,
        0.9763882160186768,
        0.020264290273189545
      ],
      "finalRms": 4.974912166595459
    },
    {
      "scale": 0.65,
      "weight": -0.05194069445133209,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.000107270447188057,
        0.9849569201469421,
        0.012398777529597282
      ],
      "finalRms": 4.979007720947266
    },
    {
      "scale": 0.7,
      "weight": -0.05593613535165787,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        3.088857920374721e-05,
        0.9899270534515381,
        0.0075581856071949005
      ],
      "finalRms": 5.001513481140137
    },
    {
      "scale": 0.75,
      "weight": -0.05993157625198364,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        1.005808462650748e-05,
        0.9928916692733765,
        0.004598001018166542
      ],
      "finalRms": 5.024035930633545
    },
    {
      "scale": 0.8,
      "weight": -0.06392701715230942,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        2.887515393013018e-06,
        0.9948988556861877,
        0.0027944662142544985
      ],
      "finalRms": 5.008411884307861
    },
    {
      "scale": 0.85,
      "weight": -0.0679224506020546,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        1.364157242278452e-06,
        0.9950385689735413,
        0.0021766379941254854
      ],
      "finalRms": 5.0070977210998535
    },
    {
      "scale": 0.9,
      "weight": -0.07191788405179977,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        5.689923341378744e-07,
        0.995610773563385,
        0.0014968401519581676
      ],
      "finalRms": 5.023268222808838
    },
    {
      "scale": 0.95,
      "weight": -0.07591332495212555,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        2.3731473675070447e-07,
        0.9961289167404175,
        0.0010292977094650269
      ],
      "finalRms": 5.023183345794678
    },
    {
      "scale": 1.0,
      "weight": -0.07990876585245132,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        1.269395824010644e-07,
        0.9954557418823242,
        0.0009077381691895425
      ],
      "finalRms": 5.027110576629639
    }
  ],
  "muted": [
    {
      "scale": 0.0,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9999823570251465,
        9.73602864995371e-10,
        3.7265874652803177e-06
      ],
      "finalRms": 4.067957401275635
    },
    {
      "scale": 0.05,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.999956488609314,
        1.0466946420706336e-08,
        1.4738557183591183e-05
      ],
      "finalRms": 4.191697597503662
    },
    {
      "scale": 0.1,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9998893737792969,
        1.1252272713591083e-07,
        5.143917223904282e-05
      ],
      "finalRms": 4.303055763244629
    },
    {
      "scale": 0.15,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9997264742851257,
        1.0674119721443276e-06,
        0.00015841798449400812
      ],
      "finalRms": 4.4377570152282715
    },
    {
      "scale": 0.2,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9990726709365845,
        1.472553049097769e-05,
        0.0006261455127969384
      ],
      "finalRms": 4.552611351013184
    },
    {
      "scale": 0.25,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9969974756240845,
        0.00013942175428383052,
        0.002180923242121935
      ],
      "finalRms": 4.659226894378662
    },
    {
      "scale": 0.3,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9907168745994568,
        0.0011600102297961712,
        0.006675397977232933
      ],
      "finalRms": 4.7572479248046875
    },
    {
      "scale": 0.35,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.9674118161201477,
        0.00948417279869318,
        0.020077992230653763
      ],
      "finalRms": 4.8403000831604
    },
    {
      "scale": 0.4,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.8739781975746155,
        0.06331077218055725,
        0.05587155371904373
      ],
      "finalRms": 4.908024787902832
    },
    {
      "scale": 0.45,
      "weight": 0.0,
      "firstTokenId": 19576,
      "answer": "Green",
      "probabilities": [
        0.6297048330307007,
        0.26250001788139343,
        0.09656836837530136
      ],
      "finalRms": 4.957779884338379
    },
    {
      "scale": 0.5,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.27950695157051086,
        0.5917162299156189,
        0.11651582270860672
      ],
      "finalRms": 5.010945796966553
    },
    {
      "scale": 0.55,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.06922578811645508,
        0.8433427214622498,
        0.07844309508800507
      ],
      "finalRms": 5.064820766448975
    },
    {
      "scale": 0.6,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.019255289807915688,
        0.9277718663215637,
        0.04619104042649269
      ],
      "finalRms": 5.097717761993408
    },
    {
      "scale": 0.65,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.005728713236749172,
        0.9634214639663696,
        0.025674311444163322
      ],
      "finalRms": 5.1357502937316895
    },
    {
      "scale": 0.7,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.0016662379493936896,
        0.978057324886322,
        0.015808824449777603
      ],
      "finalRms": 5.14256477355957
    },
    {
      "scale": 0.75,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.0006176846800372005,
        0.9855726361274719,
        0.009662214666604996
      ],
      "finalRms": 5.198666572570801
    },
    {
      "scale": 0.8,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        0.00020147058239672333,
        0.9901812672615051,
        0.005887832958251238
      ],
      "finalRms": 5.194270133972168
    },
    {
      "scale": 0.85,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        8.408819849137217e-05,
        0.991392970085144,
        0.00459106033667922
      ],
      "finalRms": 5.192681312561035
    },
    {
      "scale": 0.9,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        3.511231625452638e-05,
        0.9930654764175415,
        0.002789316698908806
      ],
      "finalRms": 5.211999416351318
    },
    {
      "scale": 0.95,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        1.879497904155869e-05,
        0.9931031465530396,
        0.0021724042017012835
      ],
      "finalRms": 5.225525379180908
    },
    {
      "scale": 1.0,
      "weight": 0.0,
      "firstTokenId": 71352,
      "answer": "Pink",
      "probabilities": [
        7.839742465876043e-06,
        0.9937153458595276,
        0.0014939905377104878
      ],
      "finalRms": 5.2282209396362305
    }
  ],
  "earlyRms": [
    0.02109001949429512,
    0.12537631392478943,
    0.17169906198978424,
    0.20160482823848724,
    0.24364788830280304,
    0.36179259419441223,
    0.49584320187568665,
    0.5103814005851746,
    0.5544310808181763,
    0.6596187949180603,
    0.7134045958518982,
    0.7140663862228394,
    0.7025489807128906,
    0.6917226314544678,
    0.6835493445396423,
    0.7342733144760132,
    0.7291736006736755,
    0.7949415445327759,
    0.8802241086959839,
    0.9738414287567139,
    1.0367977619171143,
    1.228047490119934,
    1.266257882118225,
    1.2160983085632324,
    1.4831572771072388,
    1.8046469688415527,
    2.0236976146698,
    2.4372808933258057,
    2.8068759441375732,
    3.2766172885894775,
    3.867661714553833,
    5.024448871612549,
    5.666815757751465,
    6.489997386932373,
    8.103086471557617,
    10.427781105041504
  ]
};
